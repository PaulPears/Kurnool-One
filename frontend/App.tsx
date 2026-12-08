import "./global.css";
import React, { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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

function routeFromNotificationData(data: Record<string, any> | undefined) {
  if (!data || !navigationRef.isReady()) return;
  const actionUrl = String(data.actionUrl || '').toLowerCase();
  const category = String(data.category || '').toLowerCase();

  if (actionUrl.includes('/offers') || category === 'offer' || category === 'deals' || category === 'bazaar') {
    navigationRef.navigate('Main', { screen: 'Offers' });
    return;
  }
  if (actionUrl.includes('/news') || category === 'news' || category === 'updates') {
    navigationRef.navigate('News');
    return;
  }
  if (actionUrl.includes('/rent') || category === 'rent') {
    navigationRef.navigate('HouseRent');
    return;
  }
  if (actionUrl.includes('/directory') || category === 'directory' || category === 'business') {
    navigationRef.navigate('Main', { screen: 'Directory' });
    return;
  }
  if (actionUrl.includes('/partner')) {
    navigationRef.navigate('PartnerProgram');
    return;
  }
  navigationRef.navigate('Notifications');
}

export default function App() {
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      configurePushNotificationHandler();

      const unsubAuth = onAuthStateChanged(auth, (user) => {
        if (user?.uid) {
          registerForPushNotificationsAsync(user.uid).catch(() => {});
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

      const notifResponseSub = Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
        routeFromNotificationData(data);
      });

      const coldStartNotifTimer = setTimeout(() => {
        Notifications.getLastNotificationResponseAsync()
          .then((response) => {
            const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
            if (data) routeFromNotificationData(data);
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
    <SafeAreaProvider>
      <LanguageProvider>
        <AppNavigator />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

