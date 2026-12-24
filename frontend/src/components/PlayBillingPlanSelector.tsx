import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PLAY_BILLING_ENABLED,
  PLAY_BILLING_SKUS,
  BUSINESS_PLAY_SKUS,
  PROFESSIONAL_PLAY_SKUS,
  type PlayBillingSkuConfig,
} from '../config/playBilling';
import { fetchPlayProducts, type PlayProductDisplay } from '../services/playBillingService';

interface Props {
  targetType: 'business' | 'professional';
  selectedSku: PlayBillingSkuConfig['sku'] | null; // null = Free Basic
  onSelectSku: (sku: PlayBillingSkuConfig['sku'] | null) => void;
  language: 'en' | 'te';
}

/**
 * Google Play Policy-Compliant Plan Selector for Registration Screens.
 * - Free Basic is selected by default.
 * - Paid One-Time Passes render ONLY on Android when PLAY_BILLING_ENABLED is true.
 * - Prices are fetched dynamically from Google Play Store (never hardcoded lower web prices).
 * - Listing is always saved first before launching Google Play checkout (zero orphaned payments).
 */
export default function PlayBillingPlanSelector({
  targetType,
  selectedSku,
  onSelectSku,
  language,
}: Props) {
  const skus = targetType === 'business' ? BUSINESS_PLAY_SKUS : PROFESSIONAL_PLAY_SKUS;
  const accent = targetType === 'business' ? '#2563EB' : '#0D9488';
  const [products, setProducts] = useState<Record<string, PlayProductDisplay>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') return;
    let mounted = true;
    setLoading(true);
    fetchPlayProducts(skus)
      .then((map) => {
        if (mounted) setProducts(map);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [targetType]);

  if (!PLAY_BILLING_ENABLED || Platform.OS !== 'android') {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Ionicons name="logo-google-playstore" size={16} color={accent} />
        <Text style={styles.heading}>
          {language === 'en' ? 'Choose Your Listing Plan' : 'మీ లిస్టింగ్ ప్లాన్ ఎంచుకోండి'}
        </Text>
      </View>
      <Text style={styles.subHeading}>
        {language === 'en'
          ? 'Start free or pick a Google Play one-time pass (no auto-renewal). Your listing is saved safely before checkout.'
          : 'ఉచితంగా ప్రారంభించండి లేదా Google Play ఒకేసారి పాస్ ఎంచుకోండి (ఆటో-రెన్యువల్ లేదు).'}
      </Text>

      {/* Free Basic Option */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onSelectSku(null)}
        style={[
          styles.optionCard,
          selectedSku === null && { borderColor: accent, borderWidth: 2, backgroundColor: '#F8FAFC' },
        ]}
      >
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons
              name={selectedSku === null ? 'radio-button-on' : 'radio-button-off'}
              size={18}
              color={selectedSku === null ? accent : '#94A3B8'}
            />
            <Text style={styles.optionTitle}>
              {language === 'en' ? 'Free Basic Listing' : 'ఉచిత బేసిక్ లిస్టింగ్'}
            </Text>
          </View>
          <Text style={styles.optionSub}>
            {language === 'en' ? 'Instant publication • Upgrade anytime later' : 'తక్షణ ప్రచురణ • ఎప్పుడైనా అప్‌గ్రేడ్ చేయవచ్చు'}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#E2E8F0' }]}>
          <Text style={[styles.badgeText, { color: '#0F172A' }]}>FREE</Text>
        </View>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={accent} />
          <Text style={styles.loadingText}>
            {language === 'en' ? 'Loading Google Play plans...' : 'Google Play ప్లాన్‌లు లోడ్ అవుతున్నాయి...'}
          </Text>
        </View>
      ) : (
        skus.map((sku) => {
          const cfg = PLAY_BILLING_SKUS[sku];
          const storeProduct = products[sku];
          const isSelected = selectedSku === sku;
          const isPremium = cfg.tier === 'featured';
          const available = Boolean(storeProduct?.localizedPrice);

          return (
            <TouchableOpacity
              key={sku}
              activeOpacity={0.85}
              disabled={!available}
              onPress={() => onSelectSku(sku)}
              style={[
                styles.optionCard,
                isPremium && styles.optionCardPremium,
                isSelected && { borderColor: isPremium ? '#D97706' : accent, borderWidth: 2 },
                !available && { opacity: 0.6 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? (isPremium ? '#D97706' : accent) : '#94A3B8'}
                  />
                  <Text style={[styles.optionTitle, isPremium && { color: '#92400E' }]}>
                    {cfg.fallbackTitle}
                  </Text>
                </View>
                <Text style={styles.optionSub}>
                  {cfg.durationLabel} • {language === 'en' ? 'One-time pass • No auto-renewal' : 'ఒకేసారి పాస్ • ఆటో-రెన్యువల్ లేదు'}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: available ? (isPremium ? '#D97706' : accent) : '#94A3B8' },
                ]}
              >
                <Text style={styles.badgeText}>
                  {storeProduct?.localizedPrice || (language === 'en' ? 'Unavailable' : 'లభ్యం లేదు')}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 18,
    marginBottom: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  subHeading: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
    marginTop: -4,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  optionCardPremium: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  optionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  optionSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 3,
    marginLeft: 24,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    minWidth: 74,
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
