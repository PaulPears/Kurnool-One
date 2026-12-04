import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface RazorpayModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (paymentData: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  planName: string;
  amount: number;
  entityName: string;
  customerPhone?: string;
  customerEmail?: string;
  planId?: string;
  businessId?: string;
  professionalId?: string;
}

/**
 * Google Play Payments Policy Compliant Notice (Option A):
 * Free listings & full business/pro management are 100% free inside the Android app.
 * Optional paid visibility plans are managed solely on kurnoolone.com (no in-app external checkout).
 */
export default function RazorpayModal({
  visible,
  onClose,
  planName,
  entityName,
}: RazorpayModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="globe-outline" size={24} color="#2563EB" />
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>Manage Paid Plans on KurnoolOne.com</Text>
          <Text style={styles.subtitle}>
            {entityName ? `${entityName} • ` : ''}{planName || 'Visibility Plan'}
          </Text>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
              <Text style={styles.infoText}>
                You can publish and manage your <Text style={styles.bold}>Free listing</Text> right here inside the Kurnool One app.
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="sync-circle" size={18} color="#2563EB" />
              <Text style={styles.infoText}>
                Optional paid visibility plans (Verified Badge, Featured Placement &amp; Priority Ranking) are managed securely on <Text style={styles.bold}>kurnoolone.com</Text> using your same account.
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="flash" size={18} color="#D97706" />
              <Text style={styles.infoText}>
                Once activated on the website, your plan benefits unlock automatically inside this app.
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Got It</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 16,
  },
  infoBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#334155',
  },
  bold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
