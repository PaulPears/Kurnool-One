import "./global.css";
import React, { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';
import { preloadAppOpenAd, preloadRewardedPhotoAd, showAppOpenAdIfReady } from './src/services/adService';

export default function App() {
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      const initTimer = setTimeout(() => {
        try {
          const mobileAds = require('react-native-google-mobile-ads').default;
          mobileAds()
            .initialize()
            .then(() => {
              preloadAppOpenAd(true);
              preloadRewardedPhotoAd();
            })
            .catch((e: any) => console.log('AdMob init warning:', e));
        } catch (err) {
          console.log('Mobile ads not available on current target:', err);
        }
      }, 2200);

      const appStateSub = AppState.addEventListener('change', (nextState) => {
        if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
          showAppOpenAdIfReady(false);
        }
        appStateRef.current = nextState;
      });

      return () => {
        clearTimeout(initTimer);
        appStateSub.remove();
      };
    }
  }, []);

  return (
    <LanguageProvider>
      <AppNavigator />
    </LanguageProvider>
  );
}

