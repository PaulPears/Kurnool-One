import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const EAS_PROJECT_ID = '5403418c-013b-4118-92c3-593748bd3d98';

let handlerConfigured = false;

export function configurePushNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (err) {
    console.warn('Push notification handler setup skipped:', err);
  }
}

/**
 * Requests Android 13+ / iOS notification permission, fetches the Expo Push Token,
 * and saves it to Firestore `users/{uid}.expoPushToken` so Admin broadcasts
 * (`/api/notifications/send`) deliver real device notifications.
 */
export async function registerForPushNotificationsAsync(uid: string): Promise<string | null> {
  if (!uid || Platform.OS === 'web') return null;

  try {
    configurePushNotificationHandler();

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Kurnool One Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1E40AF',
        sound: 'default',
      });
    }

    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId: EAS_PROJECT_ID,
    });
    const expoPushToken = tokenResponse?.data;
    if (!expoPushToken) {
      console.warn('[Push] No Expo push token returned');
      return null;
    }

    await setDoc(
      doc(db, 'users', uid),
      {
        expoPushToken,
        pushToken: expoPushToken,
        pushPlatform: Platform.OS,
        pushTokenUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    console.log('[Push] Registered Expo token for uid:', uid);
    return expoPushToken;
  } catch (err: any) {
    console.warn('[Push] Registration error:', err?.message || err);
    return null;
  }
}
