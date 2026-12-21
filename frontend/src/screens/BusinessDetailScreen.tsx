import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, Image, TouchableOpacity,
  Linking, Alert, Modal, TextInput, ActivityIndicator, Share, StyleSheet, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchBusinessById, fetchBusinessReviews, addBusinessReview, trackBusinessInteraction,
  recordCustomerLead, BusinessItem, BusinessReview,
} from '../services/directoryService';
import { MASTER_CATEGORIES } from '../services/directoryService';
import { auth } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAppUser } from '../services/authHelper';
import { ReportModal } from '../components/ReportModal';
import { getTodayWorkingHours, getWeeklyScheduleRows } from '../utils/workingHoursHelper';
import CustomerLeadModal, { LEAD_USER_KEY } from '../components/CustomerLeadModal';
import SwipeableImageGallery from '../components/SwipeableImageGallery';

export default function BusinessDetailScreen({ route, navigation }: any) {
  const { businessId } = route.params || {};
  const { language } = useLanguage();

  const [business, setBusiness] = useState<BusinessItem | null>(null);
  const [reviews, setReviews] = useState<BusinessReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Review Modal state
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Customer Lead Modal state
  const [leadModalVisible, setLeadModalVisible] = useState(false);
  const [galleryModalVisible, setGalleryModalVisible] = useState(false);
  const [leadActionType, setLeadActionType] = useState<'call' | 'whatsapp'>('call');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const [currentUserUid, setCurrentUserUid] = useState<string | null>(auth.currentUser?.uid || null);
  const [currentUserPhone, setCurrentUserPhone] = useState<string>('');

  useEffect(() => {
    loadBusiness();
    AsyncStorage.getItem('user').then(stored => {
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.uid || parsed.id) setCurrentUserUid(parsed.uid || parsed.id);
          if (parsed.phone) setCurrentUserPhone(parsed.phone);
        } catch { }
      }
    });
  }, [businessId]);

  const isOwner = Boolean(
    business && (
      (auth.currentUser?.uid && business.ownerUid === auth.currentUser.uid) ||
      (currentUserUid && business.ownerUid === currentUserUid) ||
      (currentUserPhone && business.phone && currentUserPhone.replace(/[^0-9]/g, '').slice(-10) === business.phone.replace(/[^0-9]/g, '').slice(-10))
    )
  );

  const logLead = async (
    b: BusinessItem | null,
    actionType: 'view' | 'call' | 'whatsapp',
    passedName?: string,
    passedPhone?: string
  ) => {
    try {
      if (!b) return;
      const currentUser = auth.currentUser;
      if (b.ownerUid && currentUser && b.ownerUid === currentUser.uid) {
        return; // Don't log owner viewing own business
      }
      let citizenName = passedName || currentUser?.displayName || 'Kurnool Resident';
      let citizenPhone = passedPhone || currentUser?.phoneNumber || '';
      let citizenArea = '';
      let citizenGender = '';

      if (!passedPhone) {
        const savedLeadUser = await AsyncStorage.getItem(LEAD_USER_KEY);
        if (savedLeadUser) {
          try {
            const p = JSON.parse(savedLeadUser);
            if (p.name) citizenName = p.name;
            if (p.phone) citizenPhone = p.phone;
          } catch { }
        }
        if (!citizenPhone) {
          const stored = await AsyncStorage.getItem('user');
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              if (parsed.name) citizenName = parsed.name;
              if (parsed.phone) citizenPhone = parsed.phone;
              if (parsed.location) citizenArea = parsed.location;
              if (parsed.gender) citizenGender = parsed.gender;
            } catch { }
          }
        }
      }

      await recordCustomerLead({
        targetId: b.id,
        targetType: 'business',
        targetOwnerUid: b.ownerUid,
        targetName: b.name_en,
        actionType,
        citizenUid: currentUser?.uid,
        citizenName,
        citizenPhone,
        citizenArea,
        citizenGender,
      });
    } catch { }
  };

  const loadBusiness = async () => {
    setLoading(true);
    try {
      const data = await fetchBusinessById(businessId);
      setBusiness(data);
      if (data) {
        logLead(data, 'view');
      }
      if (businessId) {
        trackBusinessInteraction(businessId, 'view');
        const revs = await fetchBusinessReviews(businessId);
        setReviews(revs);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const checkAndInitiateLead = async (action: 'call' | 'whatsapp') => {
    let customerPhone = '';
    let customerName = '';

    try {
      const savedLeadUser = await AsyncStorage.getItem(LEAD_USER_KEY);
      if (savedLeadUser) {
        const parsed = JSON.parse(savedLeadUser);
        customerPhone = parsed.phone || '';
        customerName = parsed.name || '';
      } else {
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          customerPhone = parsed.phone || '';
          customerName = parsed.name || '';
        }
      }
    } catch { }

    const normalizedCustPhone = String(customerPhone || '').replace(/\D/g, '').slice(-10);
    if (normalizedCustPhone.length === 10) {
      executeLeadAction(action, customerName, normalizedCustPhone);
    } else {
      setLeadActionType(action);
      setLeadModalVisible(true);
    }
  };

  const executeLeadAction = (action: 'call' | 'whatsapp', customerName?: string, customerPhone?: string) => {
    if (!business) return;
    if (businessId) trackBusinessInteraction(businessId, action);
    logLead(business, action, customerName, customerPhone);

    if (action === 'call' && business.phone) {
      Linking.openURL(`tel:${business.phone}`).catch(() => { });
    } else if (action === 'whatsapp' && (business.whatsapp || business.phone)) {
      const clean = (business.whatsapp || business.phone).replace(/[^0-9]/g, '');
      const waNumber = clean.length === 12 && clean.startsWith('91') ? clean : `91${clean.slice(-10)}`;
      const msg = encodeURIComponent(
        `Hello ${business.name_en || ''}, I found your listing on Kurnool One.\n\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone`
      );
      Linking.openURL(`https://wa.me/${waNumber}?text=${msg}`).catch(() => { });
    }
  };

  const handleCall = () => {
    checkAndInitiateLead('call');
  };

  const handleWhatsApp = () => {
    checkAndInitiateLead('whatsapp');
  };

  const handleDirections = () => {
    const rawMap = (business?.googleMapsUrl || (business as any)?.googleMapsLocation || '').trim();
    if (rawMap && /^https?:\/\//i.test(rawMap)) {
      Linking.openURL(rawMap).catch(() => { });
    } else if (business?.latitude && business?.longitude) {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${business.latitude},${business.longitude}`).catch(() => { });
    } else if (business?.address) {
      const query = encodeURIComponent(`${business.name_en}, ${business.address}, Kurnool`);
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() => { });
    }
  };

  const handleWebsite = () => {
    if (business?.website) {
      let url = business.website.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = `https://${url}`;
      }
      Linking.openURL(url).catch(() => {
        Alert.alert('Unable to open link', 'Please verify the website URL.');
      });
    }
  };

  const handleShare = async () => {
    if (!business) return;
    try {
      await Share.share({
        message: `Check out ${business.name_en} on Kurnool One!\nAddress: ${business.address}\nPhone: ${business.phone}\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone`,
      });
    } catch { }
  };

  const handleSubmitReview = async () => {
    const user = await getAppUser();
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to rate and review this business.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => { setReviewModalVisible(false); navigation.navigate('MobileFirebaseLogin'); } },
      ]);
      return;
    }
    if (!reviewComment.trim()) {
      Alert.alert('Review Required', 'Please write a brief comment.');
      return;
    }
    setSubmittingReview(true);
    try {
      await addBusinessReview(businessId, userRating, reviewComment);
      Alert.alert('Thank You', 'Your review has been submitted successfully!');
      setReviewComment('');
      setReviewModalVisible(false);
      loadBusiness();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={{ color: '#6B7280', fontSize: 16, marginBottom: 16 }}>Listing not found.</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ backgroundColor: '#2563EB', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Fixed Top Bar */}
      <View style={styles.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtn}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>
          {language === 'en' ? business.name_en : (business.name_te || business.name_en)}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity onPress={() => setReportModalVisible(true)} style={styles.navBtn}>
            <Ionicons name="flag-outline" size={20} color="#DC2626" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={styles.navBtn}>
            <Ionicons name="share-social-outline" size={22} color="#111827" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Cover / Multiple Photos Carousel (All uploaded photos, tap for fullscreen swipe) */}
        {(() => {
          const allPhotos = Array.from(
            new Set(
              [
                business.coverImage,
                business.bannerUrl,
                ...(business.images || []),
                ...((business as any).gallery || []),
                ...((business as any).galleryUrls || []),
              ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
            )
          );
          if (allPhotos.length > 1) {
            return (
              <View style={{ position: 'relative' }}>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => {
                    const screenWidth = Dimensions.get('window').width;
                    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
                    setActivePhotoIdx(idx);
                  }}
                >
                  {allPhotos.map((imgUri, idx) => (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.92}
                      onPress={() => {
                        setActivePhotoIdx(idx);
                        setGalleryModalVisible(true);
                      }}
                    >
                      <Image
                        source={{ uri: imgUri }}
                        style={[styles.coverImage, { width: Dimensions.get('window').width }]}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={{
                  position: 'absolute', bottom: 12, right: 12,
                  backgroundColor: 'rgba(0,0,0,0.65)',
                  paddingHorizontal: 10, paddingVertical: 4,
                  borderRadius: 12,
                }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                    {activePhotoIdx + 1} / {allPhotos.length} • Tap to zoom
                  </Text>
                </View>
                <SwipeableImageGallery
                  visible={galleryModalVisible}
                  photos={allPhotos}
                  initialIndex={activePhotoIdx}
                  title={business.name_en}
                  onClose={() => setGalleryModalVisible(false)}
                />
              </View>
            );
          }
          if (allPhotos.length === 1) {
            return (
              <>
                <TouchableOpacity activeOpacity={0.92} onPress={() => setGalleryModalVisible(true)}>
                  <Image
                    source={{ uri: allPhotos[0] }}
                    style={styles.coverImage}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
                <SwipeableImageGallery
                  visible={galleryModalVisible}
                  photos={allPhotos}
                  initialIndex={0}
                  title={business.name_en}
                  onClose={() => setGalleryModalVisible(false)}
                />
              </>
            );
          }
          return (
            <View style={[styles.coverImage, { backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' }]}>
              <Ionicons name="storefront-outline" size={60} color="#2563EB" />
            </View>
          );
        })()}

        <View style={styles.body}>
          {/* Header & Badges */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            {(() => {
              const bizCat = MASTER_CATEGORIES.find(c => c.id === business.categoryId);
              if (!bizCat) return null;
              return (
                <View style={[styles.categoryBadge, { backgroundColor: bizCat.bgLight, borderColor: `${bizCat.color}33` }]}>
                  <Ionicons name={(bizCat.icon as any) || 'storefront'} size={12} color={bizCat.color} />
                  <Text style={[styles.categoryBadgeText, { color: bizCat.color }]}>
                    {language === 'en' ? bizCat.name_en : bizCat.name_te}
                  </Text>
                </View>
              );
            })()}
            {(business.tier === 'featured' || business.tier === 'premium' || (business.planId as any) === 'biz_premium' || business.planId === 'yearly' || business.planId === 'premium') && !(business.planExpiresAt && new Date(business.planExpiresAt).getTime() < Date.now()) && (
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredText}>FEATURED</Text>
              </View>
            )}
            {business.priceRange && (
              <View style={styles.priceBadge}>
                <Text style={styles.priceText}>{business.priceRange}</Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.titleEn, { flexShrink: 1 }]}>{business.name_en}</Text>
            {(() => {
              const isExp = business.planExpiresAt ? new Date(business.planExpiresAt).getTime() < Date.now() : false;
              const isPaid = !isExp && (
                business.paymentStatus === 'paid' ||
                business.tier === 'standard' ||
                business.tier === 'featured' ||
                business.tier === 'premium' ||
                (!!business.planId && business.planId !== 'free' && (business.planId as any) !== 'biz_free')
              );
              return isPaid ? <Ionicons name="checkmark-circle" size={20} color="#2563EB" /> : null;
            })()}
          </View>
          {business.name_te ? <Text style={styles.titleTe}>{business.name_te}</Text> : null}

          {/* Rating (only shown once at least 1 real review exists) */}
          {Number(business.ratingCount || 0) > 0 && (
            <View style={styles.ratingRow}>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Ionicons
                    key={star}
                    name={star <= Math.round(business.ratingAvg || 0) ? 'star' : 'star-outline'}
                    size={16}
                    color="#F59E0B"
                  />
                ))}
              </View>
              <Text style={styles.ratingScore}>
                {Number(business.ratingAvg || 0).toFixed(1)}
              </Text>
              <Text style={styles.ratingCount}>
                ({business.ratingCount} {business.ratingCount === 1 ? 'review' : 'reviews'})
              </Text>
            </View>
          )}

          {/* Owner Manage Banner */}
          {isOwner && (
            <TouchableOpacity
              style={styles.ownerManageBanner}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('ManageBusiness', { businessId: business.id })}
            >
              <View style={styles.ownerManageLeft}>
                <View style={styles.ownerManageIconWrap}>
                  <Ionicons name="settings" size={20} color="#1D4ED8" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.ownerManageTitle}>You own this business</Text>
                  <Text style={styles.ownerManageSubtitle}>Tap to edit details, photos, timings &amp; view inquiries</Text>
                </View>
              </View>
              <View style={styles.ownerManageBtn}>
                <Text style={styles.ownerManageBtnText}>Manage</Text>
                <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          )}

          {/* Big Action Buttons (Free Basic = Call Only; WhatsApp & Map gated to active Paid Plans) */}
          {(() => {
            const isExp = business.planExpiresAt ? new Date(business.planExpiresAt).getTime() < Date.now() : false;
            const isPaid = !isExp && (
              business.paymentStatus === 'paid' ||
              business.tier === 'standard' ||
              business.tier === 'featured' ||
              business.tier === 'premium' ||
              (!!business.planId && business.planId !== 'free' && (business.planId as any) !== 'biz_free')
            );
            return (
              <View style={styles.actionButtonsGrid}>
                <TouchableOpacity onPress={handleCall} style={styles.actionBtnCall}>
                  <Ionicons name="call" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>Call</Text>
                </TouchableOpacity>

                {isPaid && business.whatsapp ? (
                  <TouchableOpacity onPress={handleWhatsApp} style={styles.actionBtnWa}>
                    <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                ) : null}

                {isPaid && (business.googleMapsUrl || (business.latitude && business.longitude)) ? (
                  <TouchableOpacity onPress={handleDirections} style={styles.actionBtnDir}>
                    <Ionicons name="navigate" size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>Map</Text>
                  </TouchableOpacity>
                ) : null}

                {isPaid && business.website ? (
                  <TouchableOpacity onPress={handleWebsite} style={styles.actionBtnWeb}>
                    <Ionicons name="globe-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>Website</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })()}

          {/* Information Cards */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Business Info</Text>

            <View style={styles.infoRow}>
              <Ionicons name="location" size={18} color="#2563EB" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.infoLabel}>Address</Text>
                <Text style={styles.infoValue}>{business.address}</Text>
                {business.landmark ? (
                  <Text style={styles.infoSub}>Landmark: {business.landmark}</Text>
                ) : null}
              </View>
            </View>

            {(() => {
              const weeklyRows = getWeeklyScheduleRows((business as any).operatingHours);
              const todaySummary = getTodayWorkingHours((business as any).operatingHours, business.timing);
              if (weeklyRows.length === 0 && !todaySummary) return null;
              return (
                <View style={[styles.infoRow, { marginTop: 14, alignItems: 'flex-start' }]}>
                  <Ionicons name="time" size={18} color="#2563EB" style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.infoLabel}>Working Hours</Text>
                    {todaySummary ? (
                      <Text style={[styles.infoValue, { fontWeight: '800', color: todaySummary === 'Closed Today' ? '#DC2626' : '#059669', marginBottom: weeklyRows.length > 0 ? 6 : 0 }]}>
                        {todaySummary}
                      </Text>
                    ) : null}
                    {weeklyRows.length > 0 && (
                      <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#E2E8F0', gap: 4 }}>
                        {weeklyRows.map((row) => (
                          <View key={row.key} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text style={{ fontSize: 12, fontWeight: row.isToday ? '800' : '600', color: row.isToday ? '#1D4ED8' : '#475569' }}>
                              {row.label}{row.isToday ? ' (Today)' : ''}
                            </Text>
                            <Text style={{ fontSize: 12, fontWeight: row.isToday ? '800' : '600', color: row.isClosed ? '#DC2626' : '#0F172A' }}>
                              {row.hoursText}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              );
            })()}

            {(() => {
              const isExp = business.planExpiresAt ? new Date(business.planExpiresAt).getTime() < Date.now() : false;
              const isPaidInfo = !isExp && (
                business.paymentStatus === 'paid' ||
                business.tier === 'standard' ||
                business.tier === 'featured' ||
                business.tier === 'premium' ||
                (!!business.planId && business.planId !== 'free' && (business.planId as any) !== 'biz_free')
              );
              if (!isPaidInfo) return null;
              return (
                <>
                  {business.website ? (
                    <TouchableOpacity onPress={handleWebsite} style={[styles.infoRow, { marginTop: 14 }]}>
                      <Ionicons name="globe-outline" size={18} color="#7C3AED" />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.infoLabel}>Website</Text>
                        <Text style={[styles.infoValue, { color: '#2563EB', textDecorationLine: 'underline' }]}>
                          {business.website} ↗
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : null}

                  {business.googleMapsUrl ? (
                    <TouchableOpacity onPress={handleDirections} style={[styles.infoRow, { marginTop: 14 }]}>
                      <Ionicons name="map-outline" size={18} color="#0284C7" />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.infoLabel}>Google Maps Location</Text>
                        <Text style={[styles.infoValue, { color: '#0284C7' }]}>
                          Open in Google Maps App ↗
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : null}
                </>
              );
            })()}
          </View>

          {/* Social Media & Online Profiles */}
          {(business.socialLinks?.instagram || business.socialLinks?.facebook || business.socialLinks?.youtube || business.socialLinks?.linkedin || business.website) ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {language === 'en' ? 'Social & Online Profiles' : 'సోషల్ మీడియా ప్రొఫైల్స్'}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {business.socialLinks?.instagram ? (
                  <TouchableOpacity
                    onPress={() => {
                      const url = business.socialLinks!.instagram!;
                      const target = url.startsWith('http') ? url : `https://${url}`;
                      Linking.openURL(target).catch(() => { });
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FDF2F8', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#FBCFE8' }}
                  >
                    <Ionicons name="logo-instagram" size={16} color="#DB2777" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#BE185D' }}>Instagram</Text>
                  </TouchableOpacity>
                ) : null}

                {business.socialLinks?.facebook ? (
                  <TouchableOpacity
                    onPress={() => {
                      const url = business.socialLinks!.facebook!;
                      const target = url.startsWith('http') ? url : `https://${url}`;
                      Linking.openURL(target).catch(() => { });
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#BFDBFE' }}
                  >
                    <Ionicons name="logo-facebook" size={16} color="#1D4ED8" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#1D4ED8' }}>Facebook</Text>
                  </TouchableOpacity>
                ) : null}

                {business.socialLinks?.youtube ? (
                  <TouchableOpacity
                    onPress={() => {
                      const url = business.socialLinks!.youtube!;
                      const target = url.startsWith('http') ? url : `https://${url}`;
                      Linking.openURL(target).catch(() => { });
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF2F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#FECACA' }}
                  >
                    <Ionicons name="logo-youtube" size={16} color="#DC2626" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#B91C1C' }}>YouTube</Text>
                  </TouchableOpacity>
                ) : null}

                {business.website ? (
                  <TouchableOpacity
                    onPress={handleWebsite}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0FDF4', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#BBF7D0' }}
                  >
                    <Ionicons name="globe-outline" size={16} color="#16A34A" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#15803D' }}>Website</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* About / Description */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.descriptionText}>
              {language === 'en' ? business.description_en : (business.description_te || business.description_en)}
            </Text>
          </View>

          {/* Amenities */}
          {business.amenities && business.amenities.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Amenities & Features</Text>
              <View style={styles.amenitiesWrap}>
                {business.amenities.map((item, idx) => (
                  <View key={idx} style={styles.amenityChip}>
                    <Ionicons name="checkmark-circle-outline" size={14} color="#15803D" />
                    <Text style={styles.amenityText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Reviews & Ratings Section */}
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={styles.sectionTitle}>Customer Reviews ({reviews.length})</Text>
              <TouchableOpacity
                onPress={() => setReviewModalVisible(true)}
                style={styles.writeReviewBtn}
              >
                <Ionicons name="create-outline" size={14} color="#2563EB" />
                <Text style={styles.writeReviewText}>Write Review</Text>
              </TouchableOpacity>
            </View>

            {reviews.length === 0 ? (
              <Text style={{ color: '#9CA3AF', fontSize: 13, fontStyle: 'italic' }}>
                No reviews yet. Be the first customer to leave a review!
              </Text>
            ) : (
              reviews.map(rev => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.reviewerName}>{rev.userName}</Text>
                    <View style={{ flexDirection: 'row', gap: 2 }}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Ionicons
                          key={s}
                          name={s <= rev.rating ? 'star' : 'star-outline'}
                          size={12}
                          color="#F59E0B"
                        />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.reviewComment}>{rev.comment}</Text>
                  <Text style={styles.reviewDate}>{new Date(rev.createdAt).toLocaleDateString()}</Text>
                </View>
              ))
            )}
          </View>

          {/* Third-Party Listing Disclaimer */}
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle-outline" size={16} color="#64748B" style={{ marginTop: 2 }} />
            <Text style={styles.disclaimerText}>
              Disclaimer: Information, services, and rates displayed are provided directly by this independent business. Kurnool One does not endorse, guarantee, or warranty any service quality. Users are advised to verify details independently.
            </Text>
          </View>

          {/* Report Business Link */}
          <TouchableOpacity
            onPress={() => setReportModalVisible(true)}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18, paddingVertical: 10 }}
          >
            <Ionicons name="flag-outline" size={14} color="#EF4444" />
            <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '700' }}>Report incorrect details or issue with this business</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Report Modal */}
      {business && (
        <ReportModal
          visible={reportModalVisible}
          onClose={() => setReportModalVisible(false)}
          targetId={business.id}
          targetTitle={business.name_en}
          reportType="business"
        />
      )}

      {/* Review Modal */}
      <Modal visible={reviewModalVisible} transparent animationType="slide" onRequestClose={() => setReviewModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>Rate & Review</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <Ionicons name="close" size={24} color="#4B5563" />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 10 }}>Select Star Rating:</Text>
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', marginBottom: 20 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <TouchableOpacity key={star} onPress={() => setUserRating(star)}>
                  <Ionicons
                    name={star <= userRating ? 'star' : 'star-outline'}
                    size={36}
                    color="#F59E0B"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.reviewInput}
              placeholder="Share your experience with this business..."
              placeholderTextColor="#9CA3AF"
              multiline
              maxLength={500}
              numberOfLines={4}
              textAlignVertical="top"
              value={reviewComment}
              onChangeText={setReviewComment}
            />

            <TouchableOpacity
              onPress={handleSubmitReview}
              disabled={submittingReview}
              style={styles.submitReviewBtn}
            >
              {submittingReview ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitReviewText}>Post Review</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Customer Callback & Direct Lead Modal */}
      {business ? (
        <CustomerLeadModal
          visible={leadModalVisible}
          targetName={business.name_en}
          actionType={leadActionType}
          onClose={() => setLeadModalVisible(false)}
          onSubmit={(name, phone) => {
            setLeadModalVisible(false);
            executeLeadAction(leadActionType, name, phone);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  navBtn: { padding: 4 },
  navTitle: { fontSize: 16, fontWeight: '800', color: '#111827', flex: 1, marginHorizontal: 10 },
  coverImage: { width: '100%', height: 220 },
  body: { padding: 16, paddingBottom: 60 },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedText: { fontSize: 11, fontWeight: '800', color: '#15803D' },
  featuredBadge: {
    backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6,
  },
  featuredText: { fontSize: 10, fontWeight: '900', color: '#B45309' },
  priceBadge: {
    backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6,
  },
  priceText: { fontSize: 11, fontWeight: '700', color: '#4B5563' },
  titleEn: { fontSize: 22, fontWeight: '900', color: '#111827', flexWrap: 'wrap' },
  titleTe: { fontSize: 16, fontWeight: '700', color: '#2563EB', marginTop: 2, flexWrap: 'wrap' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  stars: { flexDirection: 'row', gap: 2 },
  ratingScore: { fontSize: 14, fontWeight: '800', color: '#111827' },
  ratingCount: { fontSize: 12, color: '#6B7280' },
  actionButtonsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 16,
  },
  actionBtnCall: {
    flex: 1, minWidth: '47%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#2563EB', paddingVertical: 12, borderRadius: 14,
  },
  actionBtnWa: {
    flex: 1, minWidth: '47%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#16A34A', paddingVertical: 12, borderRadius: 14,
  },
  actionBtnDir: {
    flex: 1, minWidth: '47%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#0284C7', paddingVertical: 12, borderRadius: 14,
  },
  actionBtnWeb: {
    flex: 1, minWidth: '47%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#7C3AED', paddingVertical: 12, borderRadius: 14,
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: '#F3F4F6',
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#111827', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'nowrap' },
  infoLabel: { fontSize: 11, fontWeight: '700', color: '#9CA3AF', textTransform: 'uppercase' },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#111827', marginTop: 2, flexShrink: 1 },
  infoSub: { fontSize: 12, color: '#6B7280', marginTop: 2, flexShrink: 1 },
  descriptionText: { fontSize: 14, lineHeight: 22, color: '#4B5563' },
  amenitiesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amenityChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#F0FDF4', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: '#DCFCE7',
  },
  amenityText: { fontSize: 12, fontWeight: '600', color: '#166534' },
  writeReviewBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10,
  },
  writeReviewText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  reviewItem: {
    borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10,
    marginTop: 10,
  },
  reviewerName: { fontSize: 13, fontWeight: '800', color: '#111827' },
  reviewComment: { fontSize: 13, color: '#4B5563', marginTop: 4, lineHeight: 18 },
  reviewDate: { fontSize: 10, color: '#9CA3AF', marginTop: 4 },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  reviewInput: {
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 14, padding: 14, fontSize: 14, color: '#111827',
    marginBottom: 16, minHeight: 90,
  },
  submitReviewBtn: {
    backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 14,
    alignItems: 'center',
  },
  submitReviewText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  categoryBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
    borderWidth: 1,
  },
  categoryBadgeText: { fontSize: 11, fontWeight: '700' },
  disclaimerBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14,
    marginTop: 10, marginBottom: 20, borderWidth: 1, borderColor: '#E2E8F0',
  },
  disclaimerText: { flex: 1, fontSize: 11, color: '#64748B', lineHeight: 16 },
  ownerManageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    marginVertical: 12,
  },
  ownerManageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  ownerManageIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerManageTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E40AF',
  },
  ownerManageSubtitle: {
    fontSize: 11,
    color: '#3B82F6',
    marginTop: 2,
    lineHeight: 15,
  },
  ownerManageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  ownerManageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
