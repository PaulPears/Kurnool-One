import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TierFeaturesAccordionProps {
  mode: 'business' | 'professional';
  activeTier: 'free' | 'standard' | 'featured';
  language?: 'en' | 'te';
}

export default function TierFeaturesAccordion({
  mode,
  activeTier,
  language = 'en',
}: TierFeaturesAccordionProps) {
  const [expanded, setExpanded] = useState(false);

  const isBiz = mode === 'business';
  const tiers = isBiz
    ? [
        {
          id: 'free' as const,
          title: 'Free Basic',
          color: '#475569',
          bg: '#F8FAFC',
          border: '#E2E8F0',
          features: [
            'Public business listing in 1 category',
            'Direct phone Call button & address display',
            '7-day operating hours & 1 storefront photo',
          ],
        },
        {
          id: 'standard' as const,
          title: 'Standard Verified',
          color: '#1D4ED8',
          bg: '#EFF6FF',
          border: '#BFDBFE',
          features: [
            'Blue Verified badge & priority directory ranking',
            'Direct Call & WhatsApp inquiry buttons',
            'Up to 3 active Offers & 15 Local Market items',
            'Live Call & WhatsApp leads dashboard',
          ],
        },
        {
          id: 'featured' as const,
          title: 'Premium Featured',
          color: '#B45309',
          bg: '#FFFBEB',
          border: '#FDE68A',
          features: [
            'Gold Featured badge & top category spotlight',
            'Unlimited local Offers & up to 50 Local Market items',
            'Multi-photo gallery (up to 10) + full leads log',
          ],
        },
      ]
    : [
        {
          id: 'free' as const,
          title: 'Free Basic Pro',
          color: '#475569',
          bg: '#F8FAFC',
          border: '#E2E8F0',
          features: [
            'Public profile in 1 skill category',
            'Direct phone Call button & service areas',
            '7-day working hours & upfront rates display',
          ],
        },
        {
          id: 'standard' as const,
          title: 'Standard Pro',
          color: '#0F766E',
          bg: '#F0FDFA',
          border: '#99F6E4',
          features: [
            'Verified Pro badge & priority search ranking',
            'Direct Call & WhatsApp inquiry buttons',
            'Up to 3 active Offers & 15 Local Market items',
            'Live Call & WhatsApp inquiry dashboard',
          ],
        },
        {
          id: 'featured' as const,
          title: 'Elite Pro',
          color: '#B45309',
          bg: '#FFFBEB',
          border: '#FDE68A',
          features: [
            'Gold Elite Pro badge & top placement in Professionals',
            'Unlimited service Offers & up to 50 Local Market items',
            'Work portfolio photos (up to 4) + live inquiry log',
          ],
        },
      ];

  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.toggleRow}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="layers-outline" size={15} color={isBiz ? '#2563EB' : '#0D9488'} />
          <Text style={[styles.toggleText, { color: isBiz ? '#1D4ED8' : '#0F766E' }]}>
            {language === 'en' ? 'View Account Tier Features' : 'ఖాతా టైర్ ఫీచర్లను చూడండి'}
          </Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={isBiz ? '#2563EB' : '#0D9488'}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.listWrap}>
          {tiers.map((tier) => {
            const isCurrent = activeTier === tier.id;
            return (
              <View
                key={tier.id}
                style={[
                  styles.tierCard,
                  {
                    backgroundColor: tier.bg,
                    borderColor: isCurrent ? tier.color : tier.border,
                    borderWidth: isCurrent ? 1.5 : 1,
                  },
                ]}
              >
                <View style={styles.tierHeader}>
                  <Text style={[styles.tierTitle, { color: tier.color }]}>{tier.title}</Text>
                  {isCurrent && (
                    <View style={[styles.activePill, { backgroundColor: tier.color }]}>
                      <Text style={styles.activePillText}>
                        {language === 'en' ? 'Current Tier' : 'ప్రస్తుత టైర్'}
                      </Text>
                    </View>
                  )}
                </View>
                {tier.features.map((feat, idx) => (
                  <View key={idx} style={styles.featRow}>
                    <Ionicons name="checkmark-circle" size={13} color={tier.color} style={{ marginTop: 1 }} />
                    <Text style={styles.featText}>{feat}</Text>
                  </View>
                ))}
              </View>
            );
          })}
          <Text style={styles.footerNote}>
            {language === 'en'
              ? 'Listings created in this Android app are 100% free. Any active account tier linked to your account syncs automatically.'
              : 'ఈ యాప్‌లో లిస్టింగ్ నమోదు 100% ఉచితం. మీ ఖాతాకు ఉన్న యాక్టివ్ టైర్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: -6,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '800',
  },
  listWrap: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  tierCard: {
    borderRadius: 12,
    padding: 10,
    gap: 5,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  tierTitle: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  featRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  featText: {
    flex: 1,
    fontSize: 11.5,
    color: '#334155',
    lineHeight: 16,
  },
  footerNote: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 15,
  },
});
