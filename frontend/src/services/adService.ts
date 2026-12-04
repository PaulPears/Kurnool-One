import { Alert, Platform } from 'react-native';
import { RewardedAd, RewardedAdEventType, AdEventType, InterstitialAd, AppOpenAd } from 'react-native-google-mobile-ads';
import { getAdUnitId } from '../config/ads';

// Hold module-level references so Android RN never garbage-collects an active ad before LOADED/CLOSED fires
let preloadedRewardedAd: RewardedAd | null = null;
let isPreloadedRewardedReady = false;
let isPreloadingRewarded = false;
let activeRewardedRef: RewardedAd | null = null;
let activeInterstitialRef: InterstitialAd | null = null;

// Interstitial frequency cap: show on every 4th tap with a minimum 90-second cooldown
let interstitialTapCount = 0;
let lastInterstitialShownAt = 0;
const INTERSTITIAL_TAP_INTERVAL = 4;
const INTERSTITIAL_COOLDOWN_MS = 90_000;

// App Open Ad state (preloaded on launch + shown on cold launch / background resume with 2-min cooldown)
let preloadedAppOpenAd: AppOpenAd | null = null;
let isAppOpenReady = false;
let isLoadingAppOpen = false;
let isShowingAppOpen = false;
let lastAppOpenShownAt = 0;
let hasShownColdStartAppOpen = false;
let suppressAppOpenUntil = 0;
const APP_OPEN_COOLDOWN_MS = 120_000;

/**
 * Call before opening Camera/Gallery or external payment sheets so returning to the app
 * does not immediately trigger an App Open Ad.
 */
export const suppressNextAppOpenAd = (durationMs = 30_000): void => {
  suppressAppOpenUntil = Date.now() + durationMs;
};

export const preloadAppOpenAd = (showImmediatelyOnColdStart = false): void => {
  if (Platform.OS === 'web' || isAppOpenReady || isLoadingAppOpen) return;
  try {
    const adUnitId = getAdUnitId('APP_OPEN');
    if (!adUnitId) return;
    isLoadingAppOpen = true;
    const ad = AppOpenAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
    preloadedAppOpenAd = ad;

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      isAppOpenReady = true;
      isLoadingAppOpen = false;
      unsubLoaded();
      unsubError();
      if (showImmediatelyOnColdStart && !hasShownColdStartAppOpen) {
        showAppOpenAdIfReady(true);
      }
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, (err) => {
      console.log('AppOpenAd load warning:', err?.message || err);
      isAppOpenReady = false;
      isLoadingAppOpen = false;
      preloadedAppOpenAd = null;
      unsubLoaded();
      unsubError();
    });

    ad.load();
  } catch (err) {
    console.log('AppOpenAd init warning:', err);
    isLoadingAppOpen = false;
    isAppOpenReady = false;
    preloadedAppOpenAd = null;
  }
};

export const showAppOpenAdIfReady = (isColdStart = false): void => {
  if (Platform.OS === 'web' || isShowingAppOpen) return;
  const now = Date.now();
  if (now < suppressAppOpenUntil) return;
  if (!isColdStart && now - lastAppOpenShownAt < APP_OPEN_COOLDOWN_MS) return;

  if (!preloadedAppOpenAd || !isAppOpenReady) {
    preloadAppOpenAd(false);
    return;
  }

  try {
    const ad = preloadedAppOpenAd;
    isShowingAppOpen = true;
    isAppOpenReady = false;
    preloadedAppOpenAd = null;

    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      unsubClosed();
      isShowingAppOpen = false;
      lastAppOpenShownAt = Date.now();
      hasShownColdStartAppOpen = true;
      setTimeout(() => preloadAppOpenAd(false), 1500);
    });

    ad.show().then(() => {
      lastAppOpenShownAt = Date.now();
      hasShownColdStartAppOpen = true;
    }).catch((err) => {
      console.log('AppOpenAd show warning:', err);
      unsubClosed();
      isShowingAppOpen = false;
      setTimeout(() => preloadAppOpenAd(false), 3000);
    });
  } catch {
    isShowingAppOpen = false;
  }
};

/**
 * Preloads a Rewarded Video Ad in the background so tapping any of the 4 extra photo slots
 * opens the ad instantaneously without timeout delays.
 */
export const preloadRewardedPhotoAd = (): void => {
  if (Platform.OS === 'web' || isPreloadedRewardedReady || isPreloadingRewarded) return;
  try {
    isPreloadingRewarded = true;
    const adUnitId = getAdUnitId('REWARDED_PHOTO_UNLOCK');
    if (!adUnitId) {
      isPreloadingRewarded = false;
      return;
    }
    const ad = RewardedAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
    preloadedRewardedAd = ad;

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      isPreloadedRewardedReady = true;
      isPreloadingRewarded = false;
      unsubLoaded();
      unsubError();
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      isPreloadedRewardedReady = false;
      isPreloadingRewarded = false;
      preloadedRewardedAd = null;
      unsubLoaded();
      unsubError();
    });

    ad.load();
  } catch {
    isPreloadingRewarded = false;
    isPreloadedRewardedReady = false;
    preloadedRewardedAd = null;
  }
};

/**
 * Plays an AdMob Rewarded Video Ad when a user requests an extra photo slot (#2 to #5)
 * on Rent Houses or Kurnool Bazaar classified listings.
 *
 * CRITICAL ANDROID FIX:
 * - Holds the RewardedAd instance in a module-level ref to prevent GC before callbacks fire.
 * - Fires `onSuccess()` (which launches ImagePicker) inside `AdEventType.CLOSED` AFTER
 *   `EARNED_REWARD` so the ad activity is completely dismissed before Android opens the gallery/camera.
 */
export const playRewardedAdForPhotoUnlock = async (
  onSuccess: () => void,
  onUserCancel?: () => void
): Promise<void> => {
  if (Platform.OS === 'web') {
    onSuccess();
    return;
  }

  let finished = false;
  const finishWithReward = () => {
    if (finished) return;
    finished = true;
    activeRewardedRef = null;
    // Slight delay ensures Android AdActivity is completely torn down before launching ImagePicker
    setTimeout(() => {
      onSuccess();
      preloadRewardedPhotoAd();
    }, 250);
  };

  try {
    const adUnitId = getAdUnitId('REWARDED_PHOTO_UNLOCK');
    if (!adUnitId) {
      finishWithReward();
      return;
    }

    const usePreloaded = !!(preloadedRewardedAd && isPreloadedRewardedReady);
    const rewarded = usePreloaded
      ? preloadedRewardedAd!
      : RewardedAd.createForAdRequest(adUnitId, {
        requestNonPersonalizedAdsOnly: true,
      });

    if (usePreloaded) {
      preloadedRewardedAd = null;
      isPreloadedRewardedReady = false;
    }

    activeRewardedRef = rewarded;
    let isRewardEarned = false;
    let hasShown = false;

    // Safety timeout: If AdMob takes > 3.5s or has no fill on sideloaded/low-fill devices, gracefully unlock slot
    const timeoutTimer = setTimeout(() => {
      if (!hasShown && !finished) {
        console.warn('Rewarded Ad load timeout, granting reward fallback.');
        cleanup();
        finishWithReward();
      }
    }, 3500);

    let unsubLoaded: (() => void) | null = null;
    let unsubEarned: (() => void) | null = null;
    let unsubClosed: (() => void) | null = null;
    let unsubError: (() => void) | null = null;

    const cleanup = () => {
      clearTimeout(timeoutTimer);
      unsubLoaded?.();
      unsubEarned?.();
      unsubClosed?.();
      unsubError?.();
    };

    unsubEarned = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      isRewardEarned = true;
    });

    unsubClosed = rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      cleanup();
      if (isRewardEarned) {
        finishWithReward();
      } else {
        activeRewardedRef = null;
        preloadRewardedPhotoAd();
        Alert.alert(
          'Video Incomplete',
          'Please watch the full video to unlock additional photo slots.'
        );
        if (onUserCancel) onUserCancel();
      }
    });

    unsubError = rewarded.addAdEventListener(AdEventType.ERROR, err => {
      console.warn('Rewarded ad failed to load, granting fallback:', err);
      cleanup();
      finishWithReward();
    });

    if (usePreloaded) {
      clearTimeout(timeoutTimer);
      hasShown = true;
      rewarded.show().catch(err => {
        console.warn('Error displaying preloaded rewarded ad, fallback to grant:', err);
        cleanup();
        finishWithReward();
      });
    } else {
      unsubLoaded = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
        clearTimeout(timeoutTimer);
        hasShown = true;
        rewarded.show().catch(err => {
          console.warn('Error displaying rewarded ad, fallback to grant:', err);
          cleanup();
          finishWithReward();
        });
      });
      rewarded.load();
    }
  } catch (err) {
    console.warn('playRewardedAdForPhotoUnlock error:', err);
    finishWithReward();
  }
};

/**
 * Shows an Interstitial full-screen ad on key transition moments with a user-friendly
 * frequency cap (every 4th tap + minimum 90-second cooldown) unless `force` is true.
 */
export const showInterstitialAd = async (onDone?: () => void, force = false): Promise<void> => {
  if (Platform.OS === 'web') {
    if (onDone) onDone();
    return;
  }

  if (!force) {
    interstitialTapCount += 1;
    const now = Date.now();
    const cooldownActive = now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS;
    if (interstitialTapCount % INTERSTITIAL_TAP_INTERVAL !== 0 || cooldownActive) {
      if (onDone) onDone();
      return;
    }
  }

  let doneCalled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let unsubLoaded: (() => void) | null = null;
  let unsubClosed: (() => void) | null = null;
  let unsubError: (() => void) | null = null;

  const finish = () => {
    if (doneCalled) return;
    doneCalled = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    try { unsubLoaded?.(); } catch {}
    try { unsubClosed?.(); } catch {}
    try { unsubError?.(); } catch {}
    unsubLoaded = null;
    unsubClosed = null;
    unsubError = null;
    activeInterstitialRef = null;
    if (onDone) onDone();
  };

  try {
    const adUnitId = getAdUnitId('INTERSTITIAL');
    if (!adUnitId) {
      finish();
      return;
    }
    const interstitial = InterstitialAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
    activeInterstitialRef = interstitial;

    timer = setTimeout(() => {
      finish();
    }, 5000);

    unsubLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      if (doneCalled) return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      lastInterstitialShownAt = Date.now();
      interstitial.show().catch(() => finish());
    });

    unsubClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      finish();
    });

    unsubError = interstitial.addAdEventListener(AdEventType.ERROR, () => {
      finish();
    });

    interstitial.load();
  } catch {
    finish();
  }
};
