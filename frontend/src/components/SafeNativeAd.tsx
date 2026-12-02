import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, Platform } from 'react-native';
import {
  NativeAd,
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  NativeMediaView,
  TestIds,
} from 'react-native-google-mobile-ads';
import { ADMOB_CONFIG, IS_TEST_ADS } from '../config/ads';

/**
 * True Google AdMob Native Advanced Ad component (v15 NativeAdView).
 * Uses the configured NATIVE_ADVANCED Ad Unit ID and blends organically into feeds.
 * Returns null cleanly when no ad is filled (no hardcoded promotional placeholder).
 */
export function SafeNativeAd({ unitId }: { unitId?: string }) {
  const [nativeAd, setNativeAd] = useState<NativeAd | null>(null);

  const targetUnitId =
    unitId ||
    (IS_TEST_ADS
      ? TestIds.NATIVE
      : ADMOB_CONFIG.UNITS.NATIVE_ADVANCED);

  useEffect(() => {
    if (Platform.OS === 'web' || !targetUnitId) return;

    let mounted = true;
    let loadedAd: NativeAd | null = null;

    NativeAd.createForAdRequest(targetUnitId, {
      requestNonPersonalizedAdsOnly: true,
    })
      .then((ad) => {
        if (mounted) {
          loadedAd = ad;
          setNativeAd(ad);
        } else {
          ad.destroy();
        }
      })
      .catch((err) => {
        console.warn('Native Advanced Ad load skipped/no-fill:', err?.message || err);
      });

    return () => {
      mounted = false;
      if (loadedAd) {
        try {
          loadedAd.destroy();
        } catch {}
      }
    };
  }, [targetUnitId]);

  if (Platform.OS === 'web' || !nativeAd) {
    return null;
  }

  return (
    <NativeAdView nativeAd={nativeAd} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.adBadge}>
          <Text style={styles.adBadgeText}>Ad</Text>
        </View>
        {nativeAd.advertiser ? (
          <NativeAsset assetType={NativeAssetType.ADVERTISER}>
            <Text style={styles.advertiserText} numberOfLines={1}>
              {nativeAd.advertiser}
            </Text>
          </NativeAsset>
        ) : null}
      </View>

      <View style={styles.topRow}>
        {nativeAd.icon?.url ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: nativeAd.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}

        <View style={styles.textCol}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={styles.headline} numberOfLines={2}>
              {nativeAd.headline}
            </Text>
          </NativeAsset>
          {nativeAd.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body} numberOfLines={2}>
                {nativeAd.body}
              </Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>

      {nativeAd.mediaContent ? (
        <NativeMediaView style={styles.media} resizeMode="cover" />
      ) : null}

      {nativeAd.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text style={styles.ctaButton}>{nativeAd.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  adBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  advertiserText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  textCol: {
    flex: 1,
  },
  headline: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  body: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    lineHeight: 16,
  },
  media: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    marginBottom: 10,
  },
  ctaButton: {
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    paddingVertical: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
