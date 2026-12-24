import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PLAY_BILLING_ENABLED,
  PLAY_BILLING_SKUS,
  BUSINESS_PLAY_SKUS,
  PROFESSIONAL_PLAY_SKUS,
  type PlayBillingSkuConfig,
} from '../config/playBilling';
import {
  fetchPlayProducts,
  requestPlayPlanPurchase,
  verifyPlayPurchaseOnServer,
  subscribePlayPurchaseListeners,
  type PlayProductDisplay,
} from '../services/playBillingService';

interface Props {
  targetType: 'business' | 'professional';
  targetId: string;
  language: 'en' | 'te';
  autoPurchaseSku?: PlayBillingSkuConfig['sku'] | null;
  onUpgraded?: () => void;
}

/**
 * Google Play In-App One-Time Pass Upgrade Card (Android only).
 * - Renders ONLY when PLAY_BILLING_ENABLED is true on Android.
 * - Always displays live Google Play localized prices (never hardcoded lower web prices).
 * - Fixed-duration one-time passes (6 Months / 1 Year) — no auto-renewal.
 */
export default function PlayBillingUpgradeCard({
  targetType,
  targetId,
  language,
  autoPurchaseSku,
  onUpgraded,
}: Props) {
  const skus = targetType === 'business' ? BUSINESS_PLAY_SKUS : PROFESSIONAL_PLAY_SKUS;
  const [products, setProducts] = useState<Record<string, PlayProductDisplay>>({});
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [buyingSku, setBuyingSku] = useState<string | null>(null);
  const didAutoTriggerRef = useRef(false);
  const activePurchaseTargetRef = useRef<{ targetType: 'business' | 'professional'; targetId: string }>({
    targetType,
    targetId,
  });

  useEffect(() => {
    activePurchaseTargetRef.current = { targetType, targetId };
  }, [targetType, targetId]);

  useEffect(() => {
    if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') return;

    let mounted = true;
    setLoadingProducts(true);
    fetchPlayProducts(skus)
      .then((map) => {
        if (mounted) setProducts(map);
      })
      .finally(() => {
        if (mounted) setLoadingProducts(false);
      });

    const unsubscribe = subscribePlayPurchaseListeners(
      async (purchase) => {
        if (!skus.includes(purchase.productId as PlayBillingSkuConfig['sku'])) return;
        const { targetType: tType, targetId: tId } = activePurchaseTargetRef.current;
        const verified = await verifyPlayPurchaseOnServer({
          purchase,
          targetType: tType,
          targetId: tId,
        });
        if (!mounted) return;
        setBuyingSku(null);
        if (verified.success) {
          Alert.alert(
            language === 'en' ? 'Plan Activated!' : 'ప్లాన్ యాక్టివేట్ అయ్యింది!',
            language === 'en'
              ? `Your listing has been upgraded${verified.expiresAt ? ` (valid till ${verified.expiresAt})` : ''}.`
              : `మీ లిస్టింగ్ అప్‌గ్రేడ్ చేయబడింది${verified.expiresAt ? ` (${verified.expiresAt} వరకు చెల్లుతుంది)` : ''}.`
          );
          onUpgraded?.();
        } else {
          Alert.alert(
            language === 'en' ? 'Verification Issue' : 'ధృవీకరణ సమస్య',
            verified.error || 'Could not verify purchase. Please contact support if charged.'
          );
        }
      },
      (err) => {
        if (!mounted) return;
        setBuyingSku(null);
        if (err?.code === 'E_USER_CANCELLED') return;
        Alert.alert(
          language === 'en' ? 'Purchase Not Completed' : 'కొనుగోలు పూర్తి కాలేదు',
          err?.message || 'Google Play checkout was not completed.'
        );
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [targetType, targetId, language]);

  // Auto-launch Google Play checkout once if user picked a paid plan during registration
  useEffect(() => {
    if (
      !PLAY_BILLING_ENABLED ||
      Platform.OS !== 'android' ||
      !autoPurchaseSku ||
      didAutoTriggerRef.current ||
      loadingProducts
    ) {
      return;
    }
    if (products[autoPurchaseSku]) {
      didAutoTriggerRef.current = true;
      void handleBuy(autoPurchaseSku);
    }
  }, [autoPurchaseSku, loadingProducts, products]);

  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') {
    return null;
  }

  const handleBuy = async (sku: PlayBillingSkuConfig['sku']) => {
    if (buyingSku) return;
    setBuyingSku(sku);
    try {
      await requestPlayPlanPurchase(sku);
    } catch (err: any) {
      setBuyingSku(null);
      if (err?.code === 'E_USER_CANCELLED') return;
      Alert.alert(
        language === 'en' ? 'Unable to Start Checkout' : 'చెక్అవుట్ ప్రారంభం కాలేదు',
        err?.message || 'Please ensure Google Play Store is available and try again.'
      );
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Ionicons name="logo-google-playstore" size={18} color="#0F766E" />
        <Text style={styles.title}>
          {language === 'en' ? 'Upgrade Listing via Google Play' : 'Google Play ద్వారా అప్‌గ్రేడ్ చేయండి'}
        </Text>
      </View>
      <Text style={styles.subtitle}>
        {language === 'en'
          ? 'One-time pass (6 Months or 1 Year). No auto-renewal — renew manually anytime after expiry.'
          : 'ఒకేసారి చెల్లింపు పాస్ (6 నెలలు లేదా 1 సంవత్సరం). ఆటో-రెన్యువల్ లేదు.'}
      </Text>

      {loadingProducts ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#0F766E" />
          <Text style={styles.loadingText}>
            {language === 'en' ? 'Loading Google Play plans...' : 'ప్లాన్‌లు లోడ్ అవుతున్నాయి...'}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 10 }}>
          {skus.map((sku) => {
            const cfg = PLAY_BILLING_SKUS[sku];
            const storeProduct = products[sku];
            const isPremium = cfg.tier === 'featured';
            const isBusy = buyingSku === sku;

            return (
              <TouchableOpacity
                key={sku}
                disabled={Boolean(buyingSku) || !storeProduct}
                onPress={() => handleBuy(sku)}
                style={[
                  styles.planBtn,
                  isPremium ? styles.planBtnPremium : styles.planBtnStandard,
                  (!storeProduct || Boolean(buyingSku)) && { opacity: 0.65 },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.planTitle, isPremium && { color: '#92400E' }]}>
                    {cfg.fallbackTitle}
                  </Text>
                  <Text style={styles.planMeta}>
                    {cfg.durationLabel} • {language === 'en' ? 'One-time pass' : 'ఒకేసారి పాస్'}
                  </Text>
                </View>
                <View style={[styles.pricePill, isPremium && styles.pricePillPremium]}>
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.priceText}>
                      {storeProduct?.localizedPrice || (language === 'en' ? 'Unavailable' : 'లభ్యం లేదు')}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  loadingText: {
    fontSize: 12.5,
    color: '#64748B',
  },
  planBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  planBtnStandard: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
  },
  planBtnPremium: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  planTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  planMeta: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  pricePill: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 78,
    alignItems: 'center',
  },
  pricePillPremium: {
    backgroundColor: '#D97706',
  },
  priceText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
