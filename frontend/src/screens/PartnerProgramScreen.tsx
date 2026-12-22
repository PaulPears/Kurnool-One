import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  Alert, ActivityIndicator, StyleSheet, StatusBar, Linking, Share, Clipboard, BackHandler,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { auth, db } from '../config/firebase';
import { collection, query, where, getDocs, setDoc, doc, getDoc, updateDoc, limit } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function PartnerProgramScreen({ navigation }: any) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [isPartner, setIsPartner] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [area, setArea] = useState('');
  const [upiId, setUpiId] = useState('');
  const [partnerCode, setPartnerCode] = useState('');
  const [isEditingUpi, setIsEditingUpi] = useState(false);
  const [tempUpi, setTempUpi] = useState('');

  // Stats
  const [onboardedCount, setOnboardedCount] = useState(0);
  const [earnedCommission, setEarnedCommission] = useState(0);
  const [pendingCommission, setPendingCommission] = useState(0);
  const [partnerLedger, setPartnerLedger] = useState<any[]>([]);
  const [agreedTerms, setAgreedTerms] = useState(false);

  useEffect(() => {
    loadPartnerData();
  }, []);

  const loadPartnerData = async () => {
    setLoading(true);
    try {
      let uid = auth.currentUser?.uid;
      let userPhone = '';
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (!uid) uid = parsed.uid || parsed.id;
          userPhone = String(parsed.phone || parsed.phoneNumber || '').replace(/\D/g, '').slice(-10);
          if (parsed.name && !fullName) setFullName(parsed.name);
        } catch { }
      }
      if (!userPhone && auth.currentUser?.phoneNumber) {
        userPhone = auth.currentUser.phoneNumber.replace(/\D/g, '').slice(-10);
      }
      if (userPhone && !phone) {
        setPhone(userPhone);
        setWhatsapp(userPhone);
      }

      if (uid) {
        const [docSnap, ledgerSnap] = await Promise.all([
          getDoc(doc(db, 'partners', uid)),
          getDocs(query(collection(db, 'partner_ledger'), where('partnerUid', '==', uid), limit(20))).catch(() => null),
        ]);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setIsPartner(true);
          setFullName(data.fullName || '');
          setPhone(String(data.phone || userPhone || '').replace(/\D/g, '').slice(-10));
          setWhatsapp(String(data.whatsapp || userPhone || '').replace(/\D/g, '').slice(-10));
          setArea(data.area || '');
          setUpiId(data.upiId || '');
          setPartnerCode(data.partnerCode || '');
          setOnboardedCount(data.onboardedCount || 0);
          setEarnedCommission(data.earnedCommission || 0);
          setPendingCommission(data.pendingCommission || 0);
        } else {
          setIsPartner(false);
          setPartnerCode('');
        }
        if (ledgerSnap) {
          const rows = ledgerSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          setPartnerLedger(rows);
        }
      }
    } catch (e) {
      console.warn('Error loading partner data:', e);
    } finally {
      setLoading(false);
    }
  };

  const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

  const generateUniqueCode = async (): Promise<string> => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let unique = false;
    let code = '';
    let attempts = 0;
    while (!unique && attempts < 5) {
      attempts++;
      let randomStr = '';
      for (let i = 0; i < 4; i++) {
        randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      code = `KNL-${randomStr}`;
      try {
        const res = await fetch(`https://kurnoolone.com/api/partners/validate-code?code=${encodeURIComponent(code)}`);
        const data = await res.json();
        if (!data?.exists) {
          unique = true;
        }
      } catch {
        unique = true; // fallback if network query fails
      }
    }
    return code || `KNL-${Math.floor(1000 + Math.random() * 9000)}`;
  };

  const handleRegisterPartner = async () => {
    if (saving) return;
    if (!fullName.trim() || !phone.trim() || !upiId.trim()) {
      Alert.alert(
        language === 'en' ? 'Required Fields' : 'తప్పనిసరి వివరాలు',
        language === 'en'
          ? 'Please enter your Full Name, Phone Number, and UPI ID (for receiving commission payouts).'
          : 'దయచేసి మీ పూర్తి పేరు, ఫోన్ నంబర్ మరియు UPI ID ని నమోదు చేయండి.'
      );
      return;
    }

    if (!UPI_REGEX.test(upiId.trim())) {
      Alert.alert(
        language === 'en' ? 'Invalid UPI ID' : 'చెల్లని UPI ID',
        language === 'en'
          ? 'Please enter a valid UPI ID (e.g. yourname@oksbi, phone@ybl, etc.)'
          : 'దయచేసి సరైన UPI ID ని నమోదు చేయండి (ఉదా: yourname@oksbi).'
      );
      return;
    }

    if (!isPartner && !agreedTerms) {
      Alert.alert(
        language === 'en' ? 'Terms Agreement Required' : 'నిబంధనల అంగీకారం అవసరం',
        language === 'en'
          ? 'Please confirm that you agree to the Kurnool One Partner Terms & Monthly Payout Policy before activating your account.'
          : 'దయచేసి ఖాతాను యాక్టివేట్ చేయడానికి ముందు పార్ట్‌నర్ నిబంధనలను అంగీకరించినట్లు ధృవీకరించండి.'
      );
      return;
    }

    setSaving(true);
    try {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        Alert.alert(
          language === 'en' ? 'Invalid Phone Number' : 'చెల్లని ఫోన్ నంబర్',
          language === 'en' ? 'Please enter a valid 10-digit Indian mobile number.' : 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
        );
        setSaving(false);
        return;
      }

      const uid = auth.currentUser?.uid;
      if (!uid) {
        Alert.alert(
          language === 'en' ? 'Sign In Required' : 'లాగిన్ అవసరం',
          language === 'en'
            ? 'Please sign in to your Kurnool One account before activating your Partner Profile.'
            : 'పార్ట్‌నర్ ప్రొఫైల్ యాక్టివేట్ చేయడానికి దయచేసి ముందుగా లాగిన్ అవ్వండి.'
        );
        setSaving(false);
        return;
      }
      let code = partnerCode;

      if (isPartner) {
        // Update only editable partner profile fields (commission & code remain server/admin locked)
        await setDoc(doc(db, 'partners', uid), {
          fullName: fullName.trim(),
          phone: cleanPhone,
          whatsapp: (whatsapp ? whatsapp.replace(/\D/g, '').slice(-10) : '') || cleanPhone,
          area: area.trim() || 'Kurnool City',
          upiId: upiId.trim(),
          updatedAt: new Date().toISOString(),
        }, { merge: true });

        Alert.alert(
          language === 'en' ? 'Details Updated!' : 'వివరాలు నవీకరించబడ్డాయి!',
          language === 'en'
            ? `Your Partner profile and UPI ID (${upiId.trim()}) have been updated.`
            : `మీ పార్ట్‌నర్ వివరాలు మరియు UPI ID (${upiId.trim()}) నవీకరించబడ్డాయి.`
        );
      } else {
        if (!code || code === 'KNL-PARTNER') {
          code = await generateUniqueCode();
        }
        const partnerPayload = {
          uid,
          fullName: fullName.trim(),
          phone: cleanPhone,
          whatsapp: (whatsapp ? whatsapp.replace(/\D/g, '').slice(-10) : '') || cleanPhone,
          area: area.trim() || 'Kurnool City',
          upiId: upiId.trim(),
          partnerCode: code,
          status: 'active',
          agreedToTerms: true,
          agreedAt: new Date().toISOString(),
          onboardedCount: 0,
          earnedCommission: 0,
          pendingCommission: 0,
          updatedAt: new Date().toISOString(),
        };

        await setDoc(doc(db, 'partners', uid), partnerPayload, { merge: true });
        setIsPartner(true);
        setPartnerCode(code);

        Alert.alert(
          language === 'en' ? 'Partner Profile Activated!' : 'పార్ట్‌నర్ ప్రొఫైల్ యాక్టివేట్ అయ్యింది!',
          language === 'en'
            ? `Congratulations! Your Partner Referral Code is: ${code}\nShare this code with local shops & professionals to earn ₹50–₹250 one-time onboarding commission per new paid listing.`
            : `అభినందనలు! మీ పార్ట్‌నర్ కోడ్: ${code}\nస్థానిక వ్యాపారులు & నిపుణులతో పంచుకోండి, ప్రతి పెయిడ్ లిస్టింగ్‌పై ₹50–₹250 కమీషన్ పొందండి.`
        );
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save partner details');
    } finally {
      setSaving(false);
    }
  };

  const handleSharePartnerLink = async () => {
    const code = partnerCode || 'KNL-ONE';
    const message = language === 'en'
      ? `🚀 Grow your business in Kurnool with Kurnool One!\nGet your shop or professional services listed to receive calls and customers across the city.\n\n👉 Register with Partner Code: *${code}* to get Instant Verification!\n🌐 Website: https://kurnoolone.com/register-business\n📲 App: https://play.google.com/store/apps/details?id=com.kurnoolone`
      : `🚀 కర్నూలు వన్ ద్వారా మీ వ్యాపారం లేదా సర్వీసులను నమోదు చేసుకోండి!\nరోజూ కస్టమర్ల కాల్స్ పొందండి.\n\n👉 నా పార్ట్‌నర్ కోడ్: *${code}* తో రిజిస్టర్ చేసుకోండి!\n🌐 వెబ్‌సైట్: https://kurnoolone.com/register-business\n📲 యాప్: https://play.google.com/store/apps/details?id=com.kurnoolone`;

    try {
      await Share.share({ message });
    } catch { }
  };

  const handleCopyCode = () => {
    if (Clipboard?.setString) {
      Clipboard.setString(partnerCode);
      Alert.alert('Copied!', `Partner Code ${partnerCode} copied to clipboard.`);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#D97706" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main', { screen: 'Home' })} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.headerTitle}>
            {language === 'en' ? 'Kurnool One Partner' : 'కర్నూలు వన్ పార్ట్‌నర్'}
          </Text>
          <Text style={styles.headerSub}>
            {language === 'en' ? 'Earn money onboarding shops & service pros' : 'షాపులను చేర్పించి ఆదాయం సంపాదించండి'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {/* Hero Card */}
        <View style={styles.heroBanner}>
          <View style={styles.badgePill}>
            <Ionicons name="star" size={12} color="#D97706" />
            <Text style={styles.badgePillText}>OFFICIAL PARTNER PROGRAM</Text>
          </View>
          <Text style={styles.heroTitle}>
            {language === 'en' ? 'Earn Up to ₹250 Per Listing' : 'ప్రతి లిస్టింగ్‌పై ₹250 వరకు కమీషన్'}
          </Text>
          <Text style={styles.heroDesc}>
            {language === 'en'
              ? 'Onboard local shops, supermarkets, restaurants, doctors, plumbers & electricians in your area. Earn ₹50–₹250 per new paid listing + renewal rewards, paid monthly to your UPI ID.'
              : 'కర్నూలులోని మీ ఏరియా షాపులు, డాక్టర్లు, ప్లంబర్లు, ఎలక్ట్రీషియన్లను యాప్‌లో చేర్పించి ప్రతి పెయిడ్ లిస్టింగ్‌పై ₹50–₹250 + రెన్యూవల్ బోనస్ నెలవారీ UPI ద్వారా పొందండి.'}
          </Text>
        </View>

        {/* Live Earnings Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Ionicons name="storefront" size={22} color="#2563EB" />
            <Text style={styles.statNumber}>{onboardedCount}</Text>
            <Text style={styles.statLabel}>
              {language === 'en' ? 'Onboarded' : 'నమోదైనవి'}
            </Text>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="wallet" size={22} color="#059669" />
            <Text style={[styles.statNumber, { color: '#059669' }]}>₹{earnedCommission}</Text>
            <Text style={styles.statLabel}>
              {language === 'en' ? 'Total Paid' : 'చెల్లించినవి'}
            </Text>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="time" size={22} color="#D97706" />
            <Text style={[styles.statNumber, { color: '#D97706' }]}>₹{pendingCommission}</Text>
            <Text style={styles.statLabel}>
              {language === 'en' ? 'Pending Payout' : 'రావలసినవి'}
            </Text>
          </View>
        </View>

        {/* Partner Code Box */}
        {!isPartner ? (
          <View style={[styles.codeCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Ionicons name="sparkles" size={20} color="#16A34A" />
              <Text style={[styles.codeCardLabel, { color: '#15803D', marginBottom: 0 }]}>
                {language === 'en' ? 'UNIQUE PARTNER CODE' : 'ప్రత్యేక పార్ట్‌నర్ కోడ్'}
              </Text>
            </View>
            <View style={[styles.codeRow, { backgroundColor: '#FFFFFF', borderColor: '#86EFAC', borderStyle: 'dashed' }]}>
              <Text style={[styles.codeText, { color: '#059669', fontSize: 16 }]}>
                {language === 'en' ? '✨ Generated Upon Activation' : '✨ యాక్టివేషన్ తర్వాత పొందండి'}
              </Text>
            </View>
            <Text style={[styles.codeHint, { color: '#166534', marginTop: 8 }]}>
              {language === 'en'
                ? 'Fill your UPI payout details below and tap Activate to receive your official KNL-XXXX referral code.'
                : 'క్రింద మీ UPI వివరాలను నమోదు చేసి యాక్టివేట్ చేయండి, మీ అధికారిక KNL-XXXX కోడ్ పొందండి.'}
            </Text>
          </View>
        ) : (
          <View style={styles.codeCard}>
            <Text style={styles.codeCardLabel}>
              {language === 'en' ? 'YOUR UNIQUE PARTNER CODE' : 'మీ ప్రత్యేక పార్ట్‌నర్ కోడ్'}
            </Text>
            <View style={styles.codeRow}>
              <Text style={styles.codeText}>{partnerCode}</Text>
              <TouchableOpacity onPress={handleCopyCode} style={styles.copyBtn}>
                <Ionicons name="copy-outline" size={16} color="#2563EB" />
                <Text style={styles.copyBtnText}>Copy</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.codeHint}>
              {language === 'en'
                ? 'Merchants can enter this code during registration for attribution.'
                : 'దుకాణదారులు రిజిస్ట్రేషన్ సమయంలో ఈ కోడ్ నమోదు చేయవచ్చు.'}
            </Text>

            {/* Payout UPI ID Quick-Edit Card */}
            <View style={styles.payoutUpiBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="card-outline" size={16} color="#059669" />
                  <Text style={styles.payoutUpiTitle}>Payout UPI ID:</Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setTempUpi(upiId);
                    setIsEditingUpi(!isEditingUpi);
                  }}
                  style={styles.editUpiBtn}
                >
                  <Ionicons name={isEditingUpi ? "close-circle" : "pencil"} size={13} color="#2563EB" />
                  <Text style={styles.editUpiBtnText}>{isEditingUpi ? 'Cancel' : 'Change UPI'}</Text>
                </TouchableOpacity>

                {upiId ? (
                  <TouchableOpacity
                    onPress={() => {
                      Alert.alert(
                        'Delete UPI ID?',
                        'Are you sure you want to remove your payout UPI ID? Payouts cannot be processed until a valid UPI ID is added.',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete UPI ID',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                setSaving(true);
                                let uid = auth.currentUser?.uid;
                                if (!uid) {
                                  try {
                                    const stored = await AsyncStorage.getItem('user');
                                    if (stored) {
                                      const parsed = JSON.parse(stored);
                                      uid = parsed.uid || parsed.id;
                                    }
                                  } catch { }
                                }
                                if (uid) {
                                  await updateDoc(doc(db, 'partners', uid), {
                                    upiId: '',
                                    updatedAt: new Date().toISOString(),
                                  });
                                }
                                setUpiId('');
                                setTempUpi('');
                                setIsEditingUpi(false);
                                Alert.alert('UPI ID Deleted', 'Your UPI ID has been removed.');
                              } catch (err: any) {
                                Alert.alert('Error', err.message || 'Failed to remove UPI ID');
                              } finally {
                                setSaving(false);
                              }
                            },
                          },
                        ]
                      );
                    }}
                    style={[styles.editUpiBtn, { backgroundColor: '#FEE2E2', borderColor: '#FECACA', marginLeft: 6 }]}
                  >
                    <Ionicons name="trash-outline" size={13} color="#DC2626" />
                    <Text style={[styles.editUpiBtnText, { color: '#DC2626' }]}>Delete</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {isEditingUpi ? (
                <View style={{ marginTop: 10 }}>
                  <TextInput
                    style={styles.quickUpiInput}
                    value={tempUpi}
                    onChangeText={setTempUpi}
                    placeholder="Enter new UPI ID (e.g. name@oksbi)"
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={async () => {
                      if (saving) return;
                      if (!tempUpi.trim() || !UPI_REGEX.test(tempUpi.trim())) {
                        Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g. name@oksbi).');
                        return;
                      }
                      try {
                        setSaving(true);
                        const uid = auth.currentUser?.uid;
                        if (uid) {
                          await updateDoc(doc(db, 'partners', uid), {
                            upiId: tempUpi.trim(),
                            updatedAt: new Date().toISOString(),
                          });
                        }
                        setUpiId(tempUpi.trim());
                        setIsEditingUpi(false);
                        Alert.alert('UPI ID Updated', `Payouts will now be sent directly to: ${tempUpi.trim()}`);
                      } catch (err: any) {
                        Alert.alert('Error', err.message || 'Failed to update UPI ID');
                      } finally {
                        setSaving(false);
                      }
                    }}
                    style={styles.saveQuickUpiBtn}
                  >
                    <Text style={styles.saveQuickUpiBtnText}>Save New UPI ID</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.payoutUpiValue}>{upiId || 'No UPI ID saved yet'}</Text>
              )}
            </View>

            <TouchableOpacity onPress={handleSharePartnerLink} style={styles.shareWaBtn}>
              <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
              <Text style={styles.shareWaBtnText}>
                {language === 'en' ? 'Share Invite on WhatsApp' : 'వాట్సాప్‌లో షేర్ చేయండి'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Recent Commission History (Partner Ledger) */}
        {isPartner && (
          <View style={styles.tableCard}>
            <Text style={styles.tableTitle}>
              {language === 'en' ? 'Recent Commission History' : 'ఇటీవలి కమీషన్ చరిత్ర'}
            </Text>
            {partnerLedger.length === 0 ? (
              <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', paddingVertical: 10 }}>
                {language === 'en'
                  ? `No commissions recorded yet. Share your code ${partnerCode} with local shops & pros!`
                  : `ఇంకా కమీషన్లు నమోదు కాలేదు. మీ కోడ్ ${partnerCode} ను స్థానిక వ్యాపారులతో పంచుకోండి!`}
              </Text>
            ) : (
              partnerLedger.map((entry: any) => (
                <View key={entry.id} style={styles.tableRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{entry.entityName || 'Paid Listing'}</Text>
                    <Text style={styles.planSub}>
                      {(entry.commissionType || 'initial').toUpperCase()} • {entry.entityType || 'listing'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.commissionAmt, { color: entry.status === 'reversed' ? '#DC2626' : '#059669' }]}>
                      {entry.status === 'reversed' ? `-₹${entry.commissionAmount || 0}` : `+₹${entry.commissionAmount || 0}`}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        color: entry.status === 'paid' ? '#059669' : entry.status === 'reversed' ? '#DC2626' : '#D97706',
                        marginTop: 2,
                      }}
                    >
                      {entry.status === 'paid' ? 'PAID' : entry.status === 'reversed' ? 'REVERSED' : 'PENDING'}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Commission Table */}
        <View style={styles.tableCard}>
          <Text style={styles.tableTitle}>
            {language === 'en' ? 'Commission Payout Rates' : 'కమీషన్ ధరల పట్టిక'}
          </Text>

          <View style={styles.tableRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Basic Merchant Listing</Text>
              <Text style={styles.planSub}>Free plan</Text>
            </View>
            <Text style={[styles.commissionAmt, { color: '#64748B' }]}>₹0</Text>
          </View>

          <View style={styles.tableRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Standard Business (6 Months)</Text>
              <Text style={styles.planSub}>Standard Business Plan • One-time onboarding incentive</Text>
            </View>
            <Text style={styles.commissionAmt}>₹100</Text>
          </View>

          <View style={[styles.tableRow, { backgroundColor: '#ECFDF5', borderRadius: 8, paddingHorizontal: 8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.planName, { color: '#065F46' }]}>👑 Yearly Featured Business</Text>
              <Text style={styles.planSub}>Yearly Featured Plan • One-time onboarding incentive</Text>
            </View>
            <Text style={[styles.commissionAmt, { color: '#059669', fontSize: 16 }]}>₹250</Text>
          </View>

          <View style={styles.tableRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Standard Professional (6 Months)</Text>
              <Text style={styles.planSub}>Standard Professional Plan • One-time onboarding incentive</Text>
            </View>
            <Text style={styles.commissionAmt}>₹50</Text>
          </View>

          <View style={styles.tableRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Professional Elite (1 Year)</Text>
              <Text style={styles.planSub}>Yearly Elite Plan • One-time onboarding incentive</Text>
            </View>
            <Text style={styles.commissionAmt}>₹150</Text>
          </View>
        </View>

        {/* 4-Channel Field Partner Playbook */}
        <View style={styles.tableCard}>
          <Text style={styles.tableTitle}>
            {language === 'en' ? '💡 4 Ways to Onboard & Earn' : '💡 వ్యాపారాలను చేర్పించే 4 మార్గాలు'}
          </Text>

          {/* 1. Calling Local Businesses */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12, backgroundColor: '#EFF6FF', padding: 12, borderRadius: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="call" size={18} color="#2563EB" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E40AF' }}>
                {language === 'en' ? '1. Phone Outreach' : '1. ఫోన్ కాల్స్ ద్వారా'}
              </Text>
              <Text style={{ fontSize: 11, color: '#3B82F6', marginTop: 2, lineHeight: 15 }}>
                {language === 'en'
                  ? 'Call local shops & restaurants from local directories. Explain Kurnool One’s city-wide reach & 0% lead commission.'
                  : 'స్థానిక దుకాణదారులకు కాల్ చేసి యాప్ ద్వారా స్థానిక కస్టమర్లను ఎలా పొందవచ్చో వివరించండి.'}
              </Text>
            </View>
          </View>

          {/* 2. Direct Business Visits */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12, backgroundColor: '#F0FDF4', padding: 12, borderRadius: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="storefront" size={18} color="#16A34A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#166534' }}>
                {language === 'en' ? '2. Direct Store Visits' : '2. దుకాణాలను నేరుగా సందర్శించడం'}
              </Text>
              <Text style={{ fontSize: 11, color: '#15803D', marginTop: 2, lineHeight: 15 }}>
                {language === 'en'
                  ? 'Visit shops, function halls & showrooms in your area. Help owners register on their mobile and upload shop photos.'
                  : 'మీ సమీప షాపులు, ఫంక్షన్ హాళ్లను సందర్శించి యజమానులకు యాప్‌లో రిజిస్ట్రేషన్ చేయడంలో సహాయపడండి.'}
              </Text>
            </View>
          </View>

          {/* 3. Professional Outreach */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12, backgroundColor: '#FDF4FF', padding: 12, borderRadius: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FAE8FF', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="construct" size={18} color="#A855F7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#86198F' }}>
                {language === 'en' ? '3. Skilled Pro Outreach' : '3. నిపుణులు & టెక్నీషియన్లు'}
              </Text>
              <Text style={{ fontSize: 11, color: '#9333EA', marginTop: 2, lineHeight: 15 }}>
                {language === 'en'
                  ? 'Onboard AC technicians, electricians, plumbers, photographers & tutors to start receiving direct citizen calls.'
                  : 'ఎలక్ట్రీషియన్లు, ప్లంబర్లు, ఏసీ రిపేర్ నిపుణులను చేర్పించి వారికి నేరుగా కస్టమర్ కాల్స్ వచ్చేలా చేయండి.'}
              </Text>
            </View>
          </View>

          {/* 4. Referral Link Sharing */}
          <View style={{ flexDirection: 'row', gap: 12, backgroundColor: '#FFFBEB', padding: 12, borderRadius: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="share-social" size={18} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#92400E' }}>
                {language === 'en' ? '4. 1-Tap Referral Links' : '4. వాట్సాప్ రెఫరల్ లింక్స్'}
              </Text>
              <Text style={{ fontSize: 11, color: '#B45309', marginTop: 2, lineHeight: 15 }}>
                {language === 'en'
                  ? 'Share your unique referral link on WhatsApp status & merchant groups. You automatically get credited on activation.'
                  : 'మీ రెఫరల్ లింక్‌ను వాట్సాప్ గ్రూపులలో షేర్ చేయండి. వ్యాపారాలు రిజిస్టర్ కాగానే ఆటోమేటిక్‌గా కమీషన్ పొందండి.'}
              </Text>
            </View>
          </View>

          {/* Zero Cash Warning */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: '#FEF2F2', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#FECACA' }}>
            <Ionicons name="alert-circle" size={16} color="#DC2626" />
            <Text style={{ fontSize: 11, color: '#991B1B', fontWeight: '700', flex: 1 }}>
              {language === 'en'
                ? 'Zero-Cash Policy: Partners must never collect cash or direct personal UPI transfers from merchants.'
                : 'నగదు స్వీకరణ నిషిద్ధం: పార్ట్‌నర్లు ఎప్పుడూ వ్యాపారుల నుండి నగదు లేదా వ్యక్తిగత UPI బదిలీలను వసూలు చేయకూడదు.'}
            </Text>
          </View>
        </View>

        {/* Partner Registration / Profile Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {isPartner
              ? (language === 'en' ? 'Partner Profile & Payout Details' : 'పార్ట్‌నర్ ప్రొఫైల్ వివరాలు')
              : (language === 'en' ? 'Register as Kurnool One Partner' : 'పార్ట్‌నర్‌గా నమోదు చేసుకోండి')}
          </Text>

          <Text style={styles.inputLabel}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Suresh Kumar"
            maxLength={60}
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.inputLabel}>Mobile / WhatsApp Number *</Text>
          <TextInput
            style={styles.input}
            placeholder="10-digit phone number"
            keyboardType="phone-pad"
            maxLength={10}
            value={phone}
            onChangeText={setPhone}
          />

          <Text style={styles.inputLabel}>Your Area / Locality in Kurnool *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. B Camp, NR Peta, Joharapuram"
            maxLength={80}
            value={area}
            onChangeText={setArea}
          />

          <Text style={styles.inputLabel}>UPI ID for Direct Payouts *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. yourname@oksbi or 9848012345@ybl"
            autoCapitalize="none"
            maxLength={80}
            value={upiId}
            onChangeText={setUpiId}
          />

          {/* Bank KYC & Verified Payout Notice */}
          <View style={styles.kycNoticeBox}>
            <Ionicons name="shield-checkmark" size={20} color="#059669" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.kycNoticeTitle}>
                {language === 'en' ? 'KYC & Secure Bank Payouts' : 'సురక్షిత బ్యాంక్ చెల్లింపులు'}
              </Text>
              <Text style={styles.kycNoticeText}>
                {language === 'en'
                  ? 'Your partner account is linked to your signed-in Kurnool One account and bank-linked UPI ID. Eligible payouts (minimum ₹200 threshold) are settled monthly after a 7-day verification/refund window with a Bank UTR receipt.'
                  : 'మీ పార్ట్‌నర్ ఖాతా మీ కర్నూలు వన్ ఖాతా మరియు బ్యాంక్ లింక్డ్ UPI ID తో అనుసంధానించబడుతుంది. కనీసం ₹200 పూర్తయిన తర్వాత 7 రోజుల ధృవీకరణ అనంతరం నెలవారీ UPI ద్వారా జమ చేయబడుతుంది.'}
              </Text>
            </View>
          </View>

          {/* Mandatory Terms & Payout Policy Checkbox */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setAgreedTerms(!agreedTerms)}
            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 14, marginBottom: 16, backgroundColor: '#FFFBEB', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#FDE68A' }}
          >
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: agreedTerms ? '#D97706' : '#94A3B8', backgroundColor: agreedTerms ? '#D97706' : '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
              {agreedTerms && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: '#92400E', fontWeight: '700', lineHeight: 17 }}>
                {language === 'en'
                  ? 'I agree to the Kurnool One Partner Terms, One-Time Initial Onboarding Incentive Model (₹50–₹250 on newly referred paid listings; no renewal commissions) and Monthly UPI Settlement Policy.'
                  : 'నేను కర్నూలు వన్ పార్ట్‌నర్ నిబంధనలు, వన్-టైమ్ ఆన్‌బోర్డింగ్ ఇన్సెంటివ్ విధానం (కొత్త పెయిడ్ లిస్టింగ్‌లపై ₹50–₹250; రెన్యూవల్ కమీషన్లు ఉండవు) మరియు నెలవారీ UPI చెల్లింపు నిబంధనలను అంగీకరిస్తున్నాను.'}
              </Text>
              <TouchableOpacity
                onPress={() => Linking.openURL('https://kurnoolone.com/partner-terms').catch(() => {})}
                style={{ marginTop: 6 }}
              >
                <Text style={{ fontSize: 12, color: '#2563EB', fontWeight: '800', textDecorationLine: 'underline' }}>
                  {language === 'en' ? 'Read Kurnool One Partner Terms & Conditions ↗' : 'కర్నూలు వన్ పార్ట్‌నర్ నిబంధనలు చదవండి ↗'}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRegisterPartner}
            disabled={saving}
            style={styles.submitBtn}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isPartner
                  ? (language === 'en' ? 'Update Partner Details' : 'వివరాలు నవీకరించండి')
                  : (language === 'en' ? 'Activate Partner Account' : 'ఖాతాను యాక్టివేట్ చేయండి')}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Cash Collection Disclaimer */}
        <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 14, padding: 12, marginBottom: 14 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#991B1B', marginBottom: 4 }}>
            ⚠️ Important Payment & Cash Policy
          </Text>
          <Text style={{ fontSize: 11, color: '#7F1D1D', lineHeight: 16 }}>
            Kurnool One is NOT responsible if any Partner or individual collects cash or direct personal UPI transfers in our name. Never hand over cash or personal transfers to any individual.
          </Text>
        </View>

        {/* FAQ Section */}
        <View style={styles.faqCard}>
          <Text style={styles.faqTitle}>Frequently Asked Questions</Text>
          <Text style={styles.faqQ}>How much commission do I earn on new paid listings?</Text>
          <Text style={styles.faqA}>
            You earn a one-time onboarding incentive of ₹100 on Standard Business (6 Months), ₹250 on Yearly Featured Business (1 Year), ₹50 on Standard Professional (6 Months), and ₹150 on Professional Elite (1 Year). Commissions apply only to initial paid onboarding of newly referred listings (no renewal commissions).
          </Text>
          <Text style={styles.faqQ}>When will I receive my commission payout?</Text>
          <Text style={styles.faqA}>
            Commission payouts are settled monthly directly to your registered UPI ID once your verified balance reaches the ₹200 minimum payout threshold and clears the 7-day refund/verification window.
          </Text>
          <Text style={styles.faqQ}>Who can become a Kurnool One Partner?</Text>
          <Text style={styles.faqA}>
            Any citizen, student, homemaker (housewife), local entrepreneur, or marketing executive in Kurnool who wants to earn part-time or full-time income by helping local businesses and skilled professionals go digital.
          </Text>
          <Text style={styles.faqQ}>Can I update my UPI ID later?</Text>
          <Text style={styles.faqA}>
            Yes, you can update your UPI ID anytime from this screen. All future payouts will be sent to your updated UPI ID.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  headerSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  heroBanner: {
    backgroundColor: '#FFFBEB',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 16,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  badgePillText: { fontSize: 10, fontWeight: '900', color: '#B45309', letterSpacing: 0.5 },
  heroTitle: { fontSize: 18, fontWeight: '900', color: '#78350F' },
  heroDesc: { fontSize: 12, color: '#92400E', marginTop: 4, lineHeight: 18 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 1,
  },
  statNumber: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 6 },
  statLabel: { fontSize: 11, color: '#64748B', marginTop: 2, fontWeight: '600' },
  codeCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  codeCardLabel: { fontSize: 11, fontWeight: '800', color: '#64748B', letterSpacing: 0.5 },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  codeText: { fontSize: 18, fontWeight: '900', color: '#1E293B', letterSpacing: 1 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  copyBtnText: { fontSize: 12, fontWeight: '800', color: '#2563EB' },
  codeHint: { fontSize: 11, color: '#64748B', marginTop: 8 },
  payoutUpiBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  payoutUpiTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#166534',
  },
  payoutUpiValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 6,
    letterSpacing: 0.3,
  },
  editUpiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  editUpiBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
  quickUpiInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 8,
  },
  saveQuickUpiBtn: {
    backgroundColor: '#059669',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveQuickUpiBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  shareWaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25D366',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 14,
  },
  shareWaBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  tableCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  tableTitle: { fontSize: 14, fontWeight: '900', color: '#0F172A', marginBottom: 12 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  planName: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
  planSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  commissionAmt: { fontSize: 14, fontWeight: '900', color: '#2563EB' },
  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  formTitle: { fontSize: 15, fontWeight: '900', color: '#0F172A', marginBottom: 14 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  kycNoticeBox: {
    flexDirection: 'row',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    alignItems: 'flex-start',
  },
  kycNoticeTitle: { fontSize: 12, fontWeight: '800', color: '#065F46', marginBottom: 2 },
  kycNoticeText: { fontSize: 11, color: '#047857', lineHeight: 16 },
  submitBtn: {
    backgroundColor: '#D97706',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  submitBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  faqCard: {
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  faqTitle: { fontSize: 13, fontWeight: '800', color: '#334155', marginBottom: 10 },
  faqQ: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginTop: 6 },
  faqA: { fontSize: 11, color: '#64748B', marginTop: 2, lineHeight: 16 },
});

