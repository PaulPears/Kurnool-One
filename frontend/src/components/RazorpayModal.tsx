import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { auth } from '../config/firebase';
import { suppressNextAppOpenAd } from '../services/adService';

const API_BASE_URL = 'https://kurnool-one.web.app';
const CALLBACK_SCHEME = 'kurnoolone://payment-callback';

interface RazorpayModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (paymentData: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  planName: string;
  amount: number; // in INR
  entityName: string;
  customerPhone?: string;
  customerEmail?: string;
  planId?: string;
  businessId?: string;
  professionalId?: string;
}

function inferPlanId(amount: number, planName: string, explicitPlanId?: string): string {
  if (explicitPlanId) return explicitPlanId;
  const lower = (planName || '').toLowerCase();
  if (amount === 199 || (lower.includes('pro') && lower.includes('standard'))) return 'pro_standard';
  if (amount === 499 || lower.includes('elite')) return 'pro_elite';
  if (amount === 399 || (lower.includes('business') && lower.includes('standard'))) return 'biz_standard';
  if (amount === 999 || lower.includes('featured') || lower.includes('premium')) return 'biz_premium';
  return amount <= 250 ? 'pro_standard' : amount <= 450 ? 'biz_standard' : amount <= 600 ? 'pro_elite' : 'biz_premium';
}

function parseQueryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return params;
  const query = url.slice(qIndex + 1);
  for (const part of query.split('&')) {
    const [k, v] = part.split('=');
    if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
  }
  return params;
}

export default function RazorpayModal({
  visible,
  onClose,
  onSuccess,
  planName,
  amount,
  entityName,
  customerPhone = '',
  customerEmail = '',
  planId,
  businessId,
  professionalId,
}: RazorpayModalProps) {
  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handlePayWithRazorpay = async () => {
    setProcessing(true);
    setStatusMessage('Creating secure Razorpay order...');
    try {
      const resolvedPlanId = inferPlanId(amount, planName, planId);

      // 1. Create a real Razorpay Order via Kurnool One backend API (authenticated)
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Please sign in again before completing payment.');
      }
      const orderRes = await fetch(`${API_BASE_URL}/api/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          planId: resolvedPlanId,
          businessId: businessId || '',
          professionalId: professionalId || '',
          businessName: entityName,
          phone: customerPhone,
          email: customerEmail,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success || !orderData.orderId || !orderData.keyId) {
        throw new Error(orderData.error || 'Could not initialize Razorpay order. Please try again.');
      }

      // 2. Open official Razorpay Checkout in Chrome Custom Tab
      setStatusMessage('Opening Razorpay secure checkout...');
      const qs = new URLSearchParams({
        orderId: orderData.orderId,
        keyId: orderData.keyId,
        amount: String(orderData.amount),
        planName: orderData.planName || planName,
        entityName: entityName || 'Kurnool One',
        phone: customerPhone || '',
        email: customerEmail || '',
        redirectUrl: CALLBACK_SCHEME,
      }).toString();

      const checkoutUrl = `${API_BASE_URL}/checkout?${qs}`;
      suppressNextAppOpenAd();
      const result = await WebBrowser.openAuthSessionAsync(checkoutUrl, CALLBACK_SCHEME);

      if (result.type === 'success' && result.url) {
        const params = parseQueryParams(result.url);

        if (params.status === 'success' && params.razorpay_payment_id && params.razorpay_order_id && params.razorpay_signature) {
          // 3. Cryptographically verify Razorpay HMAC signature on server
          setStatusMessage('Verifying payment with Razorpay...');
          const verifyRes = await fetch(`${API_BASE_URL}/api/payments/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: params.razorpay_order_id,
              razorpay_payment_id: params.razorpay_payment_id,
              razorpay_signature: params.razorpay_signature,
              businessId: businessId || '',
              professionalId: professionalId || '',
              planId: resolvedPlanId,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.success) {
            throw new Error(verifyData.error || 'Payment verification failed. Contact support with your payment ID.');
          }

          setProcessing(false);
          setStatusMessage('');
          onSuccess({
            razorpay_payment_id: params.razorpay_payment_id,
            razorpay_order_id: params.razorpay_order_id,
            razorpay_signature: params.razorpay_signature,
          });
          return;
        }

        if (params.status === 'cancelled') {
          setProcessing(false);
          setStatusMessage('');
          Alert.alert('Payment Cancelled', 'No amount was charged. You can retry anytime.');
          return;
        }
      }

      // User closed Chrome Custom Tab manually
      setProcessing(false);
      setStatusMessage('');
    } catch (err: any) {
      console.error('Razorpay Checkout error:', err);
      setProcessing(false);
      setStatusMessage('');
      Alert.alert(
        'Payment Error',
        err?.message || 'Unable to complete payment. Please check your internet connection and try again.'
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.logoBox}>
                <Ionicons name="shield-checkmark" size={22} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.brandTitle}>Kurnool One Checkout</Text>
                <Text style={styles.brandSub}>Secured by Razorpay</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} disabled={processing} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#E2E8F0" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Order Summary Card */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>PLAN SUMMARY</Text>
              <Text style={styles.planTitle}>{planName}</Text>
              <Text style={styles.entityText}>{entityName}</Text>
              <View style={styles.divider} />
              <View style={styles.amountRow}>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.amountText}>₹{amount}</Text>
              </View>
            </View>

            {/* Supported Methods Info */}
            <View style={styles.methodsCard}>
              <Text style={styles.methodsTitle}>Accepted Payment Methods</Text>
              <View style={styles.methodGrid}>
                <View style={styles.methodPill}>
                  <Ionicons name="phone-portrait-outline" size={16} color="#2563EB" />
                  <Text style={styles.methodText}>UPI / GPay / PhonePe</Text>
                </View>
                <View style={styles.methodPill}>
                  <Ionicons name="card-outline" size={16} color="#2563EB" />
                  <Text style={styles.methodText}>Debit / Credit Cards</Text>
                </View>
                <View style={styles.methodPill}>
                  <Ionicons name="business-outline" size={16} color="#2563EB" />
                  <Text style={styles.methodText}>Netbanking &amp; Wallets</Text>
                </View>
              </View>
            </View>

            {/* Trust Note */}
            <View style={styles.trustRow}>
              <Ionicons name="lock-closed" size={14} color="#059669" />
              <Text style={styles.trustText}>
                256-bit SSL encrypted checkout. Instant plan activation on verification.
              </Text>
            </View>

            {/* Primary Pay Button */}
            <TouchableOpacity
              style={[styles.payBtn, processing && styles.payBtnDisabled]}
              onPress={handlePayWithRazorpay}
              disabled={processing}
              activeOpacity={0.85}
            >
              {processing ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.payBtnText}>{statusMessage || 'Processing...'}</Text>
                </View>
              ) : (
                <Text style={styles.payBtnText}>Pay ₹{amount} Securely</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose} disabled={processing} style={styles.cancelLink}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  brandSub: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 20,
    gap: 16,
  },
  summaryCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  planTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },
  entityText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  amountText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#2563EB',
  },
  methodsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  methodsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  methodGrid: {
    gap: 8,
  },
  methodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  methodText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  trustText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#065F46',
  },
  payBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  payBtnDisabled: {
    backgroundColor: '#93C5FD',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cancelLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
});
