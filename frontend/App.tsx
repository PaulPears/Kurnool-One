import "./global.css";
import React, { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { onAuthStateChanged } from 'firebase/auth';
import AppNavigator, { navigationRef } from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';
import { preloadAppOpenAd, preloadRewardedPhotoAd, showAppOpenAdIfReady } from './src/services/adService';
import { auth } from './src/config/firebase';
import {
  configurePushNotificationHandler,
  registerForPushNotificationsAsync,
} from './src/services/pushNotificationService';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import { trackAppInstallOnce } from './src/services/telemetryService';

const LAST_HANDLED_NOTIF_KEY = '@kurnool_one_last_handled_notif_id';

function routeFromNotificationData(data: Record<string, any> | undefined, fromColdStart = false) {
  if (!data || !navigationRef.isReady()) return;
  const actionUrl = String(data.actionUrl || '').toLowerCase().trim();
  const category = String(data.category || '').toLowerCase().trim();
  const screen = String(data.screen || '').toLowerCase().trim();

  // Never hijack a normal cold start when the notification payload has no routing intent
  if (fromColdStart && !actionUrl && !category && !screen) {
    return;
  }

  if (actionUrl.includes('/offers') || category === 'offer' || category === 'deals' || category === 'bazaar' || screen === 'offers') {
    navigationRef.navigate('Main', { screen: 'Offers' });
    return;
  }
  if (actionUrl.includes('/news') || category === 'news' || category === 'updates' || screen === 'news') {
    navigationRef.navigate('News');
    return;
  }
  if (actionUrl.includes('/rent') || category === 'rent' || screen === 'rent' || screen === 'houserent') {
    navigationRef.navigate('HouseRent');
    return;
  }
  if (actionUrl.includes('/directory') || category === 'directory' || category === 'business' || screen === 'directory') {
    navigationRef.navigate('Main', { screen: 'Directory' });
    return;
  }
  if (screen === 'home' || actionUrl === '/' || category === 'home') {
    navigationRef.navigate('Main');
    return;
  }
  // Only open Notifications when explicitly requested; never hijack the user on generic/home/stale intents
  if (screen === 'notifications' || actionUrl.includes('/notifications')) {
    navigationRef.navigate('Notifications');
  }
}

export default function App() {
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      configurePushNotificationHandler();
      trackAppInstallOnce().catch(() => {});

      const unsubAuth = onAuthStateChanged(auth, (user) => {
        if (user?.uid) {
          registerForPushNotificationsAsync(user.uid).catch(() => {});
          trackAppInstallOnce(user.uid).catch(() => {});
        }
      });

      const initTimer = setTimeout(() => {
        try {
          const mobileAds = require('react-native-google-mobile-ads').default;
          mobileAds()
            .initialize()
            .then(() => {
              preloadAppOpenAd(false);
              preloadRewardedPhotoAd();
            })
            .catch((e: any) => console.log('AdMob init warning:', e));
        } catch (err) {
          console.log('Mobile ads not available on current target:', err);
        }
      }, 2200);

      const notifResponseSub = Notifications.addNotificationResponseReceivedListener(async (response) => {
        if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
        const notifId = response?.notification?.request?.identifier || '';
        const notifKey = `${notifId}_${response?.notification?.date || ''}`;
        if (notifId) {
          const lastHandled = await AsyncStorage.getItem(LAST_HANDLED_NOTIF_KEY).catch(() => null);
          if (lastHandled === notifKey) return;
          await AsyncStorage.setItem(LAST_HANDLED_NOTIF_KEY, notifKey).catch(() => {});
        }
        try {
          await (Notifications as any).clearLastNotificationResponseAsync?.();
        } catch {}
        const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
        routeFromNotificationData(data, false);
      });

      const coldStartNotifTimer = setTimeout(() => {
        Notifications.getLastNotificationResponseAsync()
          .then(async (response) => {
            if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
            const notifId = response?.notification?.request?.identifier || '';
            const notifKey = `${notifId}_${response?.notification?.date || ''}`;
            const lastHandled = await AsyncStorage.getItem(LAST_HANDLED_NOTIF_KEY).catch(() => null);
            if (!notifId || lastHandled === notifKey) return;

            await AsyncStorage.setItem(LAST_HANDLED_NOTIF_KEY, notifKey).catch(() => {});
            try {
              await (Notifications as any).clearLastNotificationResponseAsync?.();
            } catch {}

            const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
            if (data && Object.keys(data).length > 0) {
              routeFromNotificationData(data, true);
            }
          })
          .catch(() => {});
      }, 1800);

      const appStateSub = AppState.addEventListener('change', (nextState) => {
        if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
          showAppOpenAdIfReady(false);
        }
        appStateRef.current = nextState;
      });

      return () => {
        unsubAuth();
        clearTimeout(initTimer);
        clearTimeout(coldStartNotifTimer);
        notifResponseSub.remove();
        appStateSub.remove();
      };
    }
  }, []);

  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <LanguageProvider>
          <AppNavigator />
        </LanguageProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

