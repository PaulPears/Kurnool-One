import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  Alert, ActivityIndicator, StyleSheet, StatusBar, Linking, Image, Modal,
  BackHandler, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchMyProfessionalProfile,
  fetchMyProfessionals,
  updateProfessionalProfile,
  uploadProfessionalAvatar,
  createBusinessOffer,
  fetchOffersByEntity,
  deleteBusinessOffer,
  uploadOfferImage,
  fetchMyLeadsPage,
  deleteProfessional,
  recordSubscriptionPayment,
  createMarketplaceItem,
  fetchMyMarketplaceItems,
  updateMarketplaceItem,
  deleteMarketplaceItem,
  ProfessionalItem,
  LeadItem,
  MarketplaceItem,
  OfferItem,
} from '../services/directoryService';

const getProfessionalPlanMeta = (p: ProfessionalItem | null) => {
  if (!p) {
    return {
      tierKey: 'free' as const,
      isPaidActive: false,
      isElite: false,
      isExpired: false,
      badgeLabel: '🆓 FREE BASIC',
      shortBadge: 'FREE',
      badgeBg: '#F1F5F9',
      badgeColor: '#475569',
      planTitle: '🆓 Free Basic Professional',
      planDesc: 'Includes profile card, Direct Call button, service areas & hours. Active visibility tiers sync automatically to your account.',
      maxProducts: 0,
    };
  }
  const isExpired = p.planExpiresAt ? new Date(p.planExpiresAt).getTime() < Date.now() : false;
  const tier = String(p.tier || '').toLowerCase();
  const planId = String(p.planId || '').toLowerCase();
  const isEliteRaw =
    tier === 'featured' ||
    tier === 'elite' ||
    tier === 'premium' ||
    planId === 'pro_elite' ||
    planId === 'pro_premium' ||
    planId === 'elite' ||
    planId === 'yearly';
  const isStandardRaw =
    !isEliteRaw &&
    (p.paymentStatus === 'paid' ||
      tier === 'standard' ||
      planId === 'pro_standard' ||
      planId === 'half_yearly');

  if (isExpired && (isEliteRaw || isStandardRaw)) {
    return {
      tierKey: 'expired' as const,
      isPaidActive: false,
      isElite: false,
      isExpired: true,
      badgeLabel: '⚠️ PLAN EXPIRED',
      shortBadge: 'EXPIRED',
      badgeBg: '#FEE2E2',
      badgeColor: '#B91C1C',
      planTitle: '⚠️ Pro Plan Expired',
      planDesc: 'Extended tier perks (WhatsApp, Live Leads, Offers, Products) are currently paused. Any active plan on your account syncs automatically.',
      maxProducts: 0,
    };
  }
  if (isEliteRaw) {
    return {
      tierKey: 'elite' as const,
      isPaidActive: true,
      isElite: true,
      isExpired: false,
      badgeLabel: '👑 ELITE PRO',
      shortBadge: '👑 ELITE PRO',
      badgeBg: '#FEF3C7',
      badgeColor: '#B45309',
      planTitle: '👑 Elite Pro (1 Year)',
      planDesc: 'Gold Crown, Homepage Spotlight, Live Client Leads, Unlimited Offers, up to 50 Local Market Items & Portfolio Gallery.',
      maxProducts: 50,
    };
  }
  if (isStandardRaw) {
    return {
      tierKey: 'standard' as const,
      isPaidActive: true,
      isElite: false,
      isExpired: false,
      badgeLabel: '☑️ STANDARD PRO',
      shortBadge: '☑️ STANDARD PRO',
      badgeBg: '#DBEAFE',
      badgeColor: '#1D4ED8',
      planTitle: '☑️ Standard Pro (6 Months)',
      planDesc: 'Blue Tick Badge, Direct Call & WhatsApp, Live Client Leads, Service Offers & up to 15 Local Market Items.',
      maxProducts: 15,
    };
  }
  return {
    tierKey: 'free' as const,
    isPaidActive: false,
    isElite: false,
    isExpired: false,
    badgeLabel: '🆓 FREE BASIC',
    shortBadge: 'FREE',
    badgeBg: '#F1F5F9',
    badgeColor: '#475569',
    planTitle: '🆓 Free Basic Professional',
    planDesc: 'Includes profile card, Direct Call button, service areas & hours. Active visibility tiers sync automatically to your account.',
    maxProducts: 0,
  };
};
import { auth, db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BusinessHoursSelector from '../components/BusinessHoursSelector';
import TierFeaturesAccordion from '../components/TierFeaturesAccordion';
import PlayBillingUpgradeCard from '../components/PlayBillingUpgradeCard';
import { PLAY_BILLING_ENABLED } from '../config/playBilling';
import { CalendarDatePickerModal } from '../components/CalendarDatePickerModal';
import { pickImageWithFreeStyleCrop } from '../utils/imageUploadHelper';

export default function ManageProfessionalScreen({ navigation, route }: any) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfessionalItem | null>(null);
  const [allProfiles, setAllProfiles] = useState<ProfessionalItem[]>([]);
  const [showProfilePicker, setShowProfilePicker] = useState(false);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [leadsCursor, setLeadsCursor] = useState<any>(null);
  const [leadsHasMore, setLeadsHasMore] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);
  const [showAllLeadsModal, setShowAllLeadsModal] = useState(false);

  // Edit fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [serviceAreas, setServiceAreas] = useState('All Kurnool');
  const [visitingCharges, setVisitingCharges] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [portfolioPhotos, setPortfolioPhotos] = useState<string[]>([]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [validUntilDate, setValidUntilDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(23, 59, 59, 999);
    return d;
  });
  const [operatingHours, setOperatingHours] = useState<any>({
    monday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    tuesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    wednesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    thursday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    friday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    saturday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    sunday: { closed: false, open: '10:00 AM', close: '08:00 PM' },
  });
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  // Offer / Special Deal State
  const getExpiryDateStr = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `Valid till ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
  };

  const [offerModalVisible, setOfferModalVisible] = useState(false);
  const [offerTitle, setOfferTitle] = useState('');
  const [discountTag, setDiscountTag] = useState('FREE INSPECTION');
  const [offerPrice, setOfferPrice] = useState('');
  const [selectedValidityDays, setSelectedValidityDays] = useState<number>(0);
  const [validUntil, setValidUntil] = useState('');
  const [offerImages, setOfferImages] = useState<string[]>([]);
  const [publishingOffer, setPublishingOffer] = useState(false);

  // Bazaar Product / Equipment Posting State
  const [bazaarModalVisible, setBazaarModalVisible] = useState(false);
  const [showOffersManagerModal, setShowOffersManagerModal] = useState(false);
  const [showProductsManagerModal, setShowProductsManagerModal] = useState(false);
  const [showPortfolioManagerModal, setShowPortfolioManagerModal] = useState(false);
  const [myBazaarItems, setMyBazaarItems] = useState<MarketplaceItem[]>([]);
  const [myOffers, setMyOffers] = useState<OfferItem[]>([]);
  const [bazaarTitle, setBazaarTitle] = useState('');
  const [bazaarPrice, setBazaarPrice] = useState('');
  const [bazaarCategory, setBazaarCategory] = useState('');
  const [bazaarDescription, setBazaarDescription] = useState('');
  const [bazaarImages, setBazaarImages] = useState<string[]>([]);
  const [publishingBazaar, setPublishingBazaar] = useState(false);

  const handleDeleteProListing = () => {
    Alert.alert(
      language === 'en' ? 'Delete Professional Profile?' : 'వృత్తి ప్రొఫైల్‌ను తొలగించాలా?',
      language === 'en'
        ? `Are you sure you want to permanently delete your professional profile? This action cannot be undone.`
        : `మీ ప్రొఫైల్ వివరాలను శాశ్వతంగా తొలగించాలనుకుంటున్నారా?`,
      [
        { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
        {
          text: language === 'en' ? 'Yes, Delete' : 'అవును, తొలగించు',
          style: 'destructive',
          onPress: async () => {
            try {
              if (profile?.id) {
                await deleteProfessional(profile.id);
                Alert.alert(
                  language === 'en' ? 'Deleted' : 'తొలగించబడింది',
                  language === 'en' ? 'Your professional profile has been removed.' : 'మీ ప్రొఫైల్ తొలగించబడింది.',
                  [{ text: 'OK', onPress: () => navigation.navigate('Main') }]
                );
              }
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete profile');
            }
          },
        },
      ]
    );
  };

  const selectedProIdRef = useRef<string | undefined>(route?.params?.proId);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (showOffersManagerModal) { setShowOffersManagerModal(false); return true; }
        if (showProductsManagerModal) { setShowProductsManagerModal(false); return true; }
        if (offerModalVisible) { setOfferModalVisible(false); return true; }
        if (bazaarModalVisible) { setBazaarModalVisible(false); return true; }
        if (showAllLeadsModal) { setShowAllLeadsModal(false); return true; }
        if (showProfilePicker) { setShowProfilePicker(false); return true; }
        return false; // Allow native Android stack back navigation
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [showOffersManagerModal, showProductsManagerModal, offerModalVisible, bazaarModalVisible, showAllLeadsModal, showProfilePicker])
  );

  const populateProfessionalFields = async (p: ProfessionalItem, uid?: string) => {
    selectedProIdRef.current = p.id;
    setProfile(p);
    setFullName(p.fullName || '');
    setPhone(p.phone || '');
    setWhatsapp(p.whatsapp || '');
    setExperienceYears(p.experienceYears?.toString() || '3');
    setServiceAreas(Array.isArray(p.serviceAreas) ? p.serviceAreas.join(', ') : 'All Kurnool');
    setVisitingCharges(p.visitingCharges || '');
    setHourlyRate(p.hourlyRate || '');
    setAvatarUrl(p.avatarUrl || '');
    setPortfolioPhotos(Array.isArray(p.portfolioPhotos) ? p.portfolioPhotos.slice(0, 4) : []);
    if ((p as any).operatingHours) {
      setOperatingHours((p as any).operatingHours);
    }
    setInstagramUrl(p.instagramUrl || '');
    setYoutubeUrl(p.youtubeUrl || '');
    setLinkedinUrl(p.linkedinUrl || '');
    setFacebookUrl(p.facebookUrl || '');
    setWebsiteUrl(p.websiteUrl || '');
    setDescription(p.description || '');

    const effectiveUid = p.userId || uid || auth.currentUser?.uid || '';
    const isExpired = (p as any).planExpiresAt ? new Date((p as any).planExpiresAt).getTime() < Date.now() : false;
    const isPaid = !isExpired && (
      p.tier === 'featured' || p.tier === 'standard' ||
      (p as any).paymentStatus === 'paid' ||
      p.planId === 'yearly' || p.planId === 'elite' || p.planId === 'premium' || p.planId === 'pro_elite' || p.planId === 'pro_premium' || p.planId === 'pro_standard'
    );
    if (isPaid) {
      const leadsRes = await fetchMyLeadsPage(effectiveUid, p.id, 10, null);
      setLeads(leadsRes.leads);
      setLeadsCursor(leadsRes.lastDoc);
      setLeadsHasMore(leadsRes.hasMore);
    } else {
      setLeads([]);
      setLeadsCursor(null);
      setLeadsHasMore(false);
    }
    try {
      const [mkt, offs] = await Promise.all([
        fetchMyMarketplaceItems(effectiveUid, undefined, p.id),
        fetchOffersByEntity(p.id),
      ]);
      setMyBazaarItems(mkt);
      setMyOffers(offs);
    } catch {}
  };

  const handleLoadMoreLeads = async () => {
    if (!profile?.id || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const effectiveUid = profile.userId || auth.currentUser?.uid || '';
      const res = await fetchMyLeadsPage(effectiveUid, profile.id, 10, leadsCursor);
      setLeads((prev) => [...prev, ...res.leads]);
      setLeadsCursor(res.lastDoc);
      setLeadsHasMore(res.hasMore);
    } finally {
      setLoadingMoreLeads(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      let uid = auth.currentUser?.uid;
      let userPhone = '';
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (!uid) uid = parsed.uid || parsed.id;
          userPhone = parsed.phone || '';
        } catch { }
      }

      const list = await fetchMyProfessionals(uid);
      setAllProfiles(list);

      let p: ProfessionalItem | null = null;
      const preferredProId = selectedProIdRef.current || route?.params?.proId;
      if (preferredProId) {
        p = list.find(item => item.id === preferredProId) || null;
        if (!p) {
          try {
            const docSnap = await getDoc(doc(db, 'professionals', preferredProId));
            if (docSnap.exists()) {
              const proData = docSnap.data();
              if (!uid || proData.userId === uid) {
                p = { id: docSnap.id, ...proData } as ProfessionalItem;
              }
            }
          } catch (fetchErr) {
            console.warn('Direct pro fetch error:', fetchErr);
          }
        }
      }

      if (!p && list && list.length > 0) {
        p = list[0];
      }

      if (!p) {
        p = await fetchMyProfessionalProfile(uid, userPhone);
      }

      if (p) {
        selectedProIdRef.current = p.id;
        await populateProfessionalFields(p, uid);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePickBazaarImage = async () => {
    try {
      const res = await pickImageWithFreeStyleCrop();
      if (res?.uri) {
        setBazaarImages(prev => [...prev, res.uri].slice(0, 3));
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to select image');
    }
  };

  const handlePublishBazaarItem = async () => {
    if (!planMeta.isPaidActive) {
      Alert.alert(
        'Paid Tier Required',
        'Local Market product listings are available with active Standard Pro (15 items) or Elite Pro (50 items) tiers.'
      );
      return;
    }
    if (myBazaarItems.length >= planMeta.maxProducts) {
      Alert.alert(
        'Product Limit Reached',
        `Your current account tier allows up to ${planMeta.maxProducts} listed products. Remove an older item to add a new one.`
      );
      return;
    }
    if (!profile || !bazaarTitle.trim() || !bazaarPrice.trim()) {
      Alert.alert('Required', 'Please enter item title and price');
      return;
    }
    setPublishingBazaar(true);
    try {
      let uploadedUrls: string[] = [];
      for (const uri of bazaarImages) {
        const url = await uploadOfferImage(uri);
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length === 0 && profile.avatarUrl) {
        uploadedUrls.push(profile.avatarUrl);
      }

      await createMarketplaceItem({
        title_en: bazaarTitle.trim(),
        price: bazaarPrice.trim().startsWith('₹') ? bazaarPrice.trim() : `₹${bazaarPrice.trim()}`,
        category: bazaarCategory || 'Other',
        description: bazaarDescription.trim() || `Offered by verified professional ${profile.fullName}.`,
        sellerName: profile.fullName,
        sellerPhone: profile.phone,
        sellerWhatsapp: profile.whatsapp || profile.phone,
        sellerUid: profile.userId || auth.currentUser?.uid || '',
        area: 'Kurnool',
        condition: 'Professional Offering',
        imageUrl: uploadedUrls[0] || '',
        images: uploadedUrls,
        status: 'active',
        sourceType: 'professional',
        proId: profile.id,
        proName: profile.fullName,
      });

      Alert.alert('Item Published!', 'Your listing is now visible in Local Market.');
      setBazaarTitle('');
      setBazaarPrice('');
      setBazaarDescription('');
      setBazaarImages([]);
      setBazaarModalVisible(false);
      const updated = await fetchMyMarketplaceItems(profile.userId || '', undefined, profile.id);
      setMyBazaarItems(updated);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to list item in Local Market');
    } finally {
      setPublishingBazaar(false);
    }
  };

  const handleMarkSoldBazaar = async (item: MarketplaceItem) => {
    try {
      await updateMarketplaceItem(item.id, { status: item.status === 'sold' ? 'active' : 'sold' });
      const updated = await fetchMyMarketplaceItems(profile?.userId || '', undefined, profile?.id);
      setMyBazaarItems(updated);
      Alert.alert('Updated', item.status === 'sold' ? 'Item marked as Active' : 'Item marked as SOLD');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to update status');
    }
  };

  const handleDeleteBazaarItem = (id: string) => {
    Alert.alert('Delete Listing', 'Remove this listing from Local Market?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMarketplaceItem(id);
            const updated = await fetchMyMarketplaceItems(profile?.userId || '', undefined, profile?.id);
            setMyBazaarItems(updated);
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to delete listing');
          }
        },
      },
    ]);
  };

  const pickAndUploadAvatar = async () => {
    if (!profile) return;
    const res = await pickImageWithFreeStyleCrop();
    if (res?.uri) {
      setUploadingAvatar(true);
      try {
        const url = await uploadProfessionalAvatar(res.uri);
        await updateProfessionalProfile(profile.id, { avatarUrl: url });
        setAvatarUrl(url);
        setProfile(prev => (prev ? { ...prev, avatarUrl: url } : null));
        Alert.alert('Success', 'Profile photo updated successfully!');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload photo');
      } finally {
        setUploadingAvatar(false);
      }
    }
  };

  const handleSaveProfile = async () => {
    if (!profile || saving) return;
    if (!fullName.trim()) {
      Alert.alert('Name Required', 'Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSaving(true);
    try {
      const areas = serviceAreas.split(',').map(s => s.trim()).filter(Boolean);
      const cleanWa = whatsapp.trim() ? whatsapp.replace(/[^0-9]/g, '').slice(-10) : cleanPhone;
      const timingSummary = operatingHours?.isOpen24x7
        ? 'Open 24 Hours'
        : operatingHours?.monday && !operatingHours.monday.closed
        ? `${operatingHours.monday.open} – ${operatingHours.monday.close}`
        : '9:00 AM – 8:00 PM';
      await updateProfessionalProfile(profile.id, {
        fullName: fullName.trim().slice(0, 100),
        phone: cleanPhone,
        whatsapp: cleanWa,
        experienceYears: Math.max(0, Math.min(70, parseInt(experienceYears, 10) || 1)),
        serviceAreas: areas.length > 0 ? areas : ['All Kurnool'],
        visitingCharges: visitingCharges.trim().slice(0, 50),
        hourlyRate: hourlyRate.trim().slice(0, 50),
        operatingHours: operatingHours,
        timing: timingSummary,
        avatarUrl: avatarUrl.trim(),
        instagramUrl: instagramUrl.trim(),
        youtubeUrl: youtubeUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        facebookUrl: facebookUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        description: description.trim().slice(0, 1500),
      });

      Alert.alert('Success', 'Professional profile & rates updated live on Kurnool One!');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const pickAndUploadPortfolioPhoto = async () => {
    if (!profile) return;
    if (!getProfessionalPlanMeta(profile).isPaidActive) {
      Alert.alert(
        language === 'en' ? 'Standard & Elite Account Feature' : 'స్టాండర్డ్ / ఎలైట్ ఫీచర్',
        language === 'en'
          ? (PLAY_BILLING_ENABLED
              ? 'Uploading up to 4 additional portfolio photos is included with Standard Pro & Elite Pro accounts. Upgrade anytime using the Google Play upgrade card above.'
              : 'Uploading up to 4 additional portfolio photos is included with Standard Pro & Elite Pro accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
          : (PLAY_BILLING_ENABLED
              ? '4 అదనపు పోర్ట్‌ఫోలియో ఫోటోలు స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటాయి. పైన ఉన్న Google Play కార్డ్ ద్వారా అప్‌గ్రేడ్ చేయండి.'
              : '4 అదనపు పోర్ట్‌ఫోలియో ఫోటోలు స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటాయి. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
        [{ text: language === 'en' ? 'OK' : 'సరే', style: 'cancel' }]
      );
      return;
    }
    if (portfolioPhotos.length >= 4) {
      Alert.alert('Limit Reached', 'You can upload up to 4 additional portfolio photos.');
      return;
    }
    const res = await pickImageWithFreeStyleCrop();
    if (res?.uri) {
      setUploadingPortfolio(true);
      try {
        const url = await uploadProfessionalAvatar(res.uri);
        const updated = [...portfolioPhotos, url].slice(0, 4);
        await updateProfessionalProfile(profile.id, { portfolioPhotos: updated });
        setPortfolioPhotos(updated);
        setProfile(prev => (prev ? { ...prev, portfolioPhotos: updated } : null));
        Alert.alert('Success', 'Portfolio photo added successfully!');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload portfolio photo');
      } finally {
        setUploadingPortfolio(false);
      }
    }
  };

  const handleRemovePortfolioPhoto = async (index: number) => {
    if (!profile) return;
    const updated = portfolioPhotos.filter((_, i) => i !== index);
    try {
      await updateProfessionalProfile(profile.id, { portfolioPhotos: updated });
      setPortfolioPhotos(updated);
      setProfile(prev => (prev ? { ...prev, portfolioPhotos: updated } : null));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to remove portfolio photo');
    }
  };

  const handlePickOfferImage = async () => {
    if (offerImages.length >= 2) {
      Alert.alert('Limit Reached', 'You can attach up to 2 photos per deal.');
      return;
    }

    if (offerImages.length === 1) {
      Alert.alert(
        'Add 2nd Photo',
        '1st photo is 100% Free! You can attach a 2nd photo to highlight service tools, work samples, or discount flyers.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Choose Photo #2',
            onPress: () => launchOfferPicker(),
          },
        ]
      );
      return;
    }

    launchOfferPicker();
  };

  const launchOfferPicker = async () => {
    try {
      const res = await pickImageWithFreeStyleCrop({
        title: 'Offer Promotional Image',
        message: 'Choose photo source to crop offer banner:',
        quality: 0.8,
      });

      if (res && res.uri) {
        setOfferImages(prev => [...prev, res.uri]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not pick image');
    }
  };

  const handleRemoveOfferImage = (index: number) => {
    setOfferImages(prev => prev.filter((_, i) => i !== index));
  };

  const handlePublishOffer = async () => {
    if (!planMeta.isPaidActive) {
      Alert.alert(
        'Paid Tier Required',
        'Publishing Service Offers is available with active Standard Pro or Elite Pro tiers.'
      );
      return;
    }
    if (!planMeta.isElite && myOffers.length >= 3) {
      Alert.alert(
        'Offer Limit Reached',
        'Standard Pro tier allows up to 3 active offers at a time. Remove an existing offer to post a new one.'
      );
      return;
    }
    if (!profile || !offerTitle.trim()) {
      Alert.alert('Required', 'Please enter a special offer headline');
      return;
    }
    if (!validUntil.trim()) {
      Alert.alert('Select Expiry Date', 'Please select an expiry date for your offer using the quick presets or Calendar.');
      return;
    }

    setPublishingOffer(true);
    try {
      let uploadedUrls: string[] = [];
      if (offerImages.length > 0) {
        for (const localUri of offerImages) {
          const remoteUrl = await uploadOfferImage(localUri);
          uploadedUrls.push(remoteUrl);
        }
      } else if (profile.avatarUrl) {
        uploadedUrls.push(profile.avatarUrl);
      }

      await createBusinessOffer({
        title_en: offerTitle.trim(),
        description_en: `Special service offer by ${profile.fullName} (${profile.category}). Call to book service.`,
        discountText: discountTag.trim(),
        offerPrice: offerPrice.trim() ? (offerPrice.trim().startsWith('₹') ? offerPrice.trim() : `₹${offerPrice.trim()}`) : '',
        businessId: profile.id,
        businessName: profile.fullName,
        validUntil: validUntil.trim(),
        expiresAt: validUntilDate.toISOString(),
        bannerUrl: uploadedUrls[0] || '',
        images: uploadedUrls,
        phone: profile.phone,
        category: profile.category,
        ownerUid: profile.userId || auth.currentUser?.uid || '',
      } as any);

      const updatedOffers = await fetchOffersByEntity(profile.id).catch(() => myOffers);
      setMyOffers(updatedOffers);
      Alert.alert('Offer Published!', 'Your service offer is now live on the Offers tab for all citizens in Kurnool.');
      setOfferTitle('');
      setOfferPrice('');
      setValidUntil('');
      setSelectedValidityDays(0);
      setOfferImages([]);
      setOfferModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to publish offer');
    } finally {
      setPublishingOffer(false);
    }
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('Main');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.loadingText}>Loading Professional Portal...</Text>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Professional Dashboard</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="briefcase-outline" size={48} color="#0D9488" />
          </View>
          <Text style={styles.emptyTitle}>No Professional Profile Found</Text>
          <Text style={styles.emptySub}>
            You haven&apos;t listed your professional profile yet. Join Kurnool&apos;s leading doctors, creators, freelancers, and technicians.
          </Text>
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => navigation.navigate('RegisterProfessional')}
          >
            <Text style={styles.createBtnText}>+ List Professional Profile Now</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const planMeta = getProfessionalPlanMeta(profile);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{profile.fullName}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>{profile.category} • Kurnool One Pro</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity onPress={() => navigation.navigate('ProfessionalDetail', { proId: profile.id })} style={{ padding: 4 }}>
            <Ionicons name="eye-outline" size={22} color="#0D9488" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Register Another Profile Action */}
        <View style={{ marginBottom: 12 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('RegisterProfessional')}
            style={{
              backgroundColor: '#F0FDFA',
              borderWidth: 1.5,
              borderColor: '#99F6E4',
              borderStyle: 'dashed',
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Ionicons name="add-circle" size={18} color="#0D9488" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488' }}>
              {language === 'en' ? '+ Register Another Professional Service' : '+ మరొక వృత్తి సేవను నమోదు చేయండి'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Multi-Profile Switcher */}
        {allProfiles.length > 1 && (
          <TouchableOpacity
            onPress={() => setShowProfilePicker(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F0FDFA',
              borderWidth: 1,
              borderColor: '#99F6E4',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 12,
              marginBottom: 12,
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
              <Ionicons name="swap-horizontal" size={18} color="#0D9488" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#134E4A', flex: 1, flexShrink: 1 }} numberOfLines={1} ellipsizeMode="tail">
                {language === 'en' ? `${profile.fullName} (${profile.category})` : `${profile.fullName} (${profile.category})`}
              </Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488', flexShrink: 0 }}>
              {language === 'en' ? 'Switch ▼' : 'మార్చు ▼'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Dynamic Pricing Plan & Upgrade Badge (Top) */}
        <View style={[styles.planBanner, { marginBottom: 14 }]}>
          <Ionicons
            name={planMeta.isElite ? 'ribbon' : planMeta.isPaidActive ? 'shield-checkmark' : 'information-circle'}
            size={22}
            color={planMeta.isElite ? '#D97706' : planMeta.isPaidActive ? '#2563EB' : '#64748B'}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.planBannerTitle}>
              {planMeta.planTitle}
            </Text>
            <Text style={styles.planBannerSub}>
              {planMeta.planDesc}
            </Text>
            {profile.planExpiresAt ? (
              <Text style={{ fontSize: 11, fontWeight: '700', color: planMeta.isExpired ? '#DC2626' : '#0F766E', marginTop: 3 }}>
                {planMeta.isExpired ? `Expired on: ${profile.planExpiresAt}` : `Valid till: ${profile.planExpiresAt}`}
              </Text>
            ) : null}
          </View>
        </View>

        <TierFeaturesAccordion
          mode="professional"
          activeTier={planMeta.isElite ? 'featured' : planMeta.isPaidActive ? 'standard' : 'free'}
          language={language}
        />

        <PlayBillingUpgradeCard
          targetType="professional"
          targetId={profile.id}
          language={language}
          autoPurchaseSku={route?.params?.autoPurchaseSku || null}
          onUpgraded={() => { void loadData(); }}
        />

        {/* Analytics Card */}
        <View style={styles.analyticsCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={styles.analyticsTitle}>Client Inquiries & Reach</Text>
            <View style={[styles.verifiedBadge, { backgroundColor: planMeta.badgeBg, borderColor: planMeta.badgeBg }]}>
              <Text style={[styles.verifiedBadgeText, { color: planMeta.badgeColor }]}>{planMeta.shortBadge}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={styles.metricBox}>
              <Ionicons name="eye-outline" size={18} color="#0D9488" />
              <Text style={styles.metricValue}>{(profile as any).viewCount ?? leads.filter(l => l.actionType === 'view').length}</Text>
              <Text style={styles.metricLabel}>Profile Views</Text>
            </View>

            <View style={styles.metricBox}>
              <Ionicons name="call-outline" size={18} color="#10B981" />
              <Text style={styles.metricValue}>{(profile as any).callCount ?? leads.filter(l => l.actionType === 'call').length}</Text>
              <Text style={styles.metricLabel}>Call Taps</Text>
            </View>

            <View style={styles.metricBox}>
              <Ionicons name="logo-whatsapp" size={18} color="#059669" />
              <Text style={styles.metricValue}>{(profile as any).whatsappCount ?? leads.filter(l => l.actionType === 'whatsapp').length}</Text>
              <Text style={styles.metricLabel}>WhatsApp</Text>
            </View>

            <View style={styles.metricBox}>
              <Ionicons name="star" size={18} color="#F59E0B" />
              <Text style={styles.metricValue}>
                {(profile.ratingCount || 0) > 0 ? Number(profile.ratingAvg || 5).toFixed(1) : '—'}
              </Text>
              <Text style={styles.metricLabel}>Rating</Text>
            </View>
          </View>
        </View>

        {/* Pending Activation Info Notice (Read-Only) */}
        {profile.paymentStatus === 'unpaid' && (
          <View
            style={{
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Ionicons name="time-outline" size={20} color="#DC2626" />
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#991B1B' }}>
                {language === 'en' ? 'Profile Pending Activation' : 'ప్రొఫైల్ యాక్టివేషన్ పెండింగ్‌లో ఉంది'}
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: '#7F1D1D', lineHeight: 18 }}>
              {language === 'en'
                ? (PLAY_BILLING_ENABLED
                    ? 'This profile is currently awaiting activation. You can upgrade right now using the Google Play card above, or any active tier on your account will sync automatically.'
                    : 'This profile is currently awaiting account tier activation outside this app. Once active on your account, it syncs here automatically.')
                : (PLAY_BILLING_ENABLED
                    ? 'ఈ ప్రొఫైల్ యాక్టివేషన్ కోసం వేచి ఉంది. పైన ఉన్న Google Play కార్డ్ ద్వారా ఇప్పుడే అప్‌గ్రేడ్ చేయవచ్చు లేదా మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'
                    : 'ఈ ప్రొఫైల్ ప్రస్తుతం యాక్టివేషన్ కోసం వేచి ఉంది. మీ ఖాతాలో యాక్టివేట్ అయిన వెంటనే ఇక్కడ ఆటోమేటిక్‌గా సింక్ అవుతుంది.')}
            </Text>
          </View>
        )}

        {/* Broadcast Deal / Offer Banner */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            if (!planMeta.isPaidActive) {
              Alert.alert(
                language === 'en' ? 'Standard & Elite Account Feature' : 'వెరిఫైడ్ ప్రొఫెషనల్ ఫీచర్',
                language === 'en'
                  ? (PLAY_BILLING_ENABLED
                      ? 'Broadcasting service offers and discounts is included with Standard Pro and Elite Pro accounts. Upgrade anytime using the Google Play upgrade card above.'
                      : 'Broadcasting service offers and discounts is included with Standard Pro and Elite Pro accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
                  : (PLAY_BILLING_ENABLED
                      ? 'సేవా ఆఫర్లు స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటాయి. పైన ఉన్న Google Play కార్డ్ ద్వారా అప్‌గ్రేడ్ చేయండి.'
                      : 'సేవా ఆఫర్లు స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటాయి. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
                [{ text: language === 'en' ? 'OK' : 'సరే', style: 'cancel' }]
              );
              return;
            }
            if (!planMeta.isElite && myOffers.length >= 3) {
              Alert.alert(
                'Offer Limit Reached',
                'Standard Pro allows up to 3 active offers. Delete an old offer below to post a new one.'
              );
              return;
            }
            setOfferModalVisible(true);
          }}
          style={styles.offerCtaCard}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="flame" size={18} color="#FEF08A" />
              <Text style={styles.offerCtaTitle}>Post an Offer</Text>
              {!planMeta.isPaidActive && (
                <View style={{ backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>STANDARD+</Text>
                </View>
              )}
            </View>
            <Text style={styles.offerCtaSub}>
              Publish special offers, discounts and seasonal promotions for Kurnool residents.
            </Text>
          </View>
          <View style={styles.offerCtaBtn}>
            <Text style={styles.offerCtaBtnText}>Post Offer →</Text>
          </View>
        </TouchableOpacity>

        {/* Compact Active Offers Summary Card (Opens Dedicated Manage All Modal) */}
        <View style={{ marginTop: 12, marginBottom: 4, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>
              🔥 {language === 'en' ? 'Active Offers' : 'యాక్టివ్ ఆఫర్లు'} ({myOffers.length})
            </Text>
            <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
              {language === 'en' ? 'View, post or remove active offers' : 'మీ ఆఫర్లను నిర్వహించండి'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              onPress={() => {
                if (!planMeta.isPaidActive) {
                  Alert.alert('Paid Tier Required', 'Publishing Service Offers is included with active Standard Pro or Elite Pro tiers.');
                  return;
                }
                if (!planMeta.isElite && myOffers.length >= 3) {
                  Alert.alert('Offer Limit Reached', 'Standard Pro tier allows up to 3 active offers. Remove an existing offer to post a new one.');
                  return;
                }
                setOfferModalVisible(true);
              }}
              style={{ backgroundColor: '#FFFBEB', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#FDE68A' }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#B45309' }}>+ Post</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowOffersManagerModal(true)}
              style={{ backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>Manage All →</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Dedicated Active Offers Manager Modal */}
        <Modal
          visible={showOffersManagerModal}
          animationType="slide"
          onRequestClose={() => setShowOffersManagerModal(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>
                  🔥 Manage Active Offers ({myOffers.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                  Post new deals or remove expired offers
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (!planMeta.isPaidActive) {
                      Alert.alert('Paid Tier Required', 'Publishing Service Offers is included with active Standard Pro or Elite Pro tiers.');
                      return;
                    }
                    if (!planMeta.isElite && myOffers.length >= 3) {
                      Alert.alert('Offer Limit Reached', 'Standard Pro tier allows up to 3 active offers. Remove an existing offer to post a new one.');
                      return;
                    }
                    setShowOffersManagerModal(false);
                    setOfferModalVisible(true);
                  }}
                  style={{ backgroundColor: '#D97706', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+ Post</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowOffersManagerModal(false)} style={{ padding: 6 }}>
                  <Ionicons name="close" size={24} color="#0F172A" />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              {myOffers.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                  <Ionicons name="pricetag-outline" size={40} color="#94A3B8" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#334155', marginTop: 10 }}>No active offers</Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Tap + Post above to publish a new deal.</Text>
                </View>
              ) : (
                myOffers.map((off) => (
                  <View key={off.id} style={[styles.leadCard, { marginBottom: 0 }]}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#111827' }} numberOfLines={1}>
                        {off.title_en}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#D97706', marginTop: 2 }}>
                        {off.discountText} {off.validUntil ? `• ${off.validUntil}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        Alert.alert('Delete Offer', 'Remove this active offer from Kurnool One?', [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                await deleteBusinessOffer(off.id);
                                setMyOffers((prev) => prev.filter((x) => x.id !== off.id));
                              } catch {
                                Alert.alert('Error', 'Could not delete offer.');
                              }
                            },
                          },
                        ]);
                      }}
                      style={{ backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                    >
                      <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* Sell Equipment / Tools / Products on Local Market */}
        <TouchableOpacity
          onPress={() => {
            if (!planMeta.isPaidActive) {
              Alert.alert(
                language === 'en' ? 'Standard & Elite Account Feature' : 'ప్రో ప్రొడక్ట్ ఫీచర్',
                language === 'en'
                  ? (PLAY_BILLING_ENABLED
                      ? 'Listing items in Local Market is included with Standard Pro (up to 15 items) and Elite Pro (up to 50 items) accounts. Upgrade anytime using the Google Play upgrade card above.'
                      : 'Listing items in Local Market is included with Standard Pro (up to 15 items) and Elite Pro (up to 50 items) accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
                  : (PLAY_BILLING_ENABLED
                      ? 'లోకల్ మార్కెట్‌లో ఉత్పత్తుల జాబితా స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటుంది. పైన ఉన్న Google Play కార్డ్ ద్వారా అప్‌గ్రేడ్ చేయండి.'
                      : 'కర్నూలు బజార్‌లో ఉత్పత్తుల జాబితా స్టాండర్డ్ ప్రో మరియు ఎలైట్ ప్రో ఖాతాలకు అందుబాటులో ఉంటుంది. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
                [{ text: 'OK', style: 'cancel' }]
              );
              return;
            }
            if (myBazaarItems.length >= planMeta.maxProducts) {
              Alert.alert(
                'Product Limit Reached',
                `Your current account tier allows up to ${planMeta.maxProducts} listed products. Remove an older item to add a new one.`
              );
              return;
            }
            setBazaarModalVisible(true);
          }}
          style={[styles.offerCtaCard, { backgroundColor: '#065F46', borderColor: '#059669', marginTop: 10 }]}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Ionicons name="cart" size={18} color="#A7F3D0" />
              <Text style={[styles.offerCtaTitle, { color: '#FFFFFF', flexShrink: 1 }]} numberOfLines={1}>
                {language === 'en' ? 'Post in Local Market' : 'లోకల్ మార్కెట్‌లో పోస్ట్ చేయండి'}
              </Text>
              {!planMeta.isPaidActive && (
                <View style={{ backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>STANDARD+</Text>
                </View>
              )}
            </View>
            <Text style={[styles.offerCtaSub, { color: '#D1FAE5' }]}>
              {planMeta.isPaidActive
                ? `List up to ${planMeta.maxProducts} items in Local Market (${myBazaarItems.length} listed).`
                : 'Sell tools, equipment, spare parts, or products to citizens across Kurnool.'}
            </Text>
          </View>
          <View style={[styles.offerCtaBtn, { backgroundColor: '#059669' }]}>
            <Text style={[styles.offerCtaBtnText, { color: '#FFFFFF' }]}>+ Sell Item →</Text>
          </View>
        </TouchableOpacity>

        {/* Compact My Products Summary Card (Opens Dedicated Manager Modal) */}
        {(() => {
          const maxProducts = planMeta.isPaidActive ? planMeta.maxProducts : 0;
          const activeCount = myBazaarItems.filter(i => i.status !== 'sold').length;
          return (
            <View style={{ marginTop: 12, marginBottom: 12, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>
                  🛍️ {language === 'en' ? 'My Products' : 'నా ఉత్పత్తులు'} ({planMeta.isPaidActive ? `${myBazaarItems.length} / ${maxProducts}` : myBazaarItems.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                  {planMeta.isPaidActive
                    ? `${activeCount} Active • Mark sold or delete anytime`
                    : 'Included with active Standard Pro (15) or Elite Pro (50) tiers'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (!planMeta.isPaidActive) {
                      Alert.alert('Paid Tier Required', 'Local Market product listings are included with active Standard Pro (15 items) or Elite Pro (50 items) tiers.');
                      return;
                    }
                    if (myBazaarItems.length >= maxProducts) {
                      Alert.alert(
                        'Product Limit Reached',
                        `Your current account tier allows up to ${maxProducts} listed products. Remove an older item to add a new one.`
                      );
                      return;
                    }
                    setBazaarModalVisible(true);
                  }}
                  style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#A7F3D0' }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>+ Add</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowProductsManagerModal(true)}
                  style={{ backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>Manage All →</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}

        {/* Dedicated Products Manager Modal */}
        <Modal
          visible={showProductsManagerModal}
          animationType="slide"
          onRequestClose={() => setShowProductsManagerModal(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>
                  🛍️ Manage My Products ({myBazaarItems.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                  Mark items sold or delete to free up product slots
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (!planMeta.isPaidActive) {
                      Alert.alert('Paid Tier Required', 'Local Market product listings are included with active Standard Pro (15 items) or Elite Pro (50 items) tiers.');
                      return;
                    }
                    if (myBazaarItems.length >= planMeta.maxProducts) {
                      Alert.alert('Product Limit Reached', `Your current account tier allows up to ${planMeta.maxProducts} listed products. Remove an older item to add a new one.`);
                      return;
                    }
                    setShowProductsManagerModal(false);
                    setBazaarModalVisible(true);
                  }}
                  style={{ backgroundColor: '#059669', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+ Add</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowProductsManagerModal(false)} style={{ padding: 6 }}>
                  <Ionicons name="close" size={24} color="#0F172A" />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              {myBazaarItems.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                  <Ionicons name="bag-outline" size={40} color="#94A3B8" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#334155', marginTop: 10 }}>No products listed</Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Tap + Add above to list an item in Local Market.</Text>
                </View>
              ) : (
                myBazaarItems.map((item) => (
                <View key={item.id} style={[styles.leadCard, { marginBottom: 0 }]}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#111827' }} numberOfLines={1}>
                      {item.title_en || (item as any).title}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#059669', marginTop: 2 }}>
                      {String(item.price || '').startsWith('₹') ? item.price : `₹${item.price}`}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                      Status: {item.status?.toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => handleMarkSoldBazaar(item)}
                      style={{ backgroundColor: item.status === 'sold' ? '#059669' : '#F59E0B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                        {item.status === 'sold' ? 'Activate' : 'Mark Sold'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteBazaarItem(item.id)}
                      style={{ backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                    >
                      <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* ─── CLIENT LEADS SECTION (STANDARD PRO & ELITE PRO ONLY) ─────────────── */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.sectionHeader}>
              {language === 'en' ? 'Inquiries' : 'విచారణలు'} ({leads.length})
            </Text>
            {!planMeta.isPaidActive && (
              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#B45309' }}>🔒 PAID</Text>
              </View>
            )}
          </View>
          {planMeta.isPaidActive && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {leads.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowAllLeadsModal(true)}
                  style={{ backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ fontSize: 11, color: '#FFFFFF', fontWeight: '800' }}>Manage All →</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={loadData} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="refresh" size={14} color="#0D9488" />
                <Text style={{ fontSize: 12, color: '#0D9488', fontWeight: '700' }}>Refresh</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {!planMeta.isPaidActive ? (
          <View style={[styles.emptyLeadsBox, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
            <Ionicons name="lock-closed" size={26} color="#D97706" />
            <Text style={[styles.emptyLeadsTitle, { color: '#92400E' }]}>
              {leads.length > 0
                ? `${leads.length} Client Lead${leads.length > 1 ? 's' : ''} Recorded`
                : 'Call & WhatsApp Inquiry Log'}
            </Text>
            <Text style={[styles.emptyLeadsSub, { color: '#78350F' }]}>
              {PLAY_BILLING_ENABLED
                ? 'Live client inquiry details are included with Standard Pro & Elite Pro accounts. Upgrade anytime using the Google Play card above.'
                : 'Live client inquiry details are included with Standard Pro & Elite Pro accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.'}
            </Text>
          </View>
        ) : leads.length === 0 ? (
          <View style={styles.emptyLeadsBox}>
            <Ionicons name="notifications-outline" size={26} color="#94A3B8" />
            <Text style={styles.emptyLeadsTitle}>No Leads Yet</Text>
            <Text style={styles.emptyLeadsSub}>
              When citizens in Kurnool view your profile or initiate a call/WhatsApp inquiry, their lead details will appear here instantly.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10, marginBottom: 16 }}>
            {leads.map((item, idx) => (
                <View key={item.id || idx} style={styles.leadCard}>
                  <View style={[
                    styles.leadIconWrap,
                    { backgroundColor: item.actionType === 'call' ? '#ECFDF5' : item.actionType === 'whatsapp' ? '#F0FDF4' : '#EFF6FF' }
                  ]}>
                    <Ionicons
                      name={item.actionType === 'call' ? 'call' : item.actionType === 'whatsapp' ? 'logo-whatsapp' : 'eye'}
                      size={16}
                      color={item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#0D9488'}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={styles.leadCitizenName}>{item.citizenName || 'Kurnool Resident'}</Text>
                      <View style={[
                        styles.leadBadge,
                        { backgroundColor: item.actionType === 'call' ? '#ECFDF5' : item.actionType === 'whatsapp' ? '#F0FDF4' : '#EFF6FF' }
                      ]}>
                        <Text style={[
                          styles.leadBadgeText,
                          { color: item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#0D9488' }
                        ]}>
                          {item.actionType === 'call' ? 'CALL' : item.actionType === 'whatsapp' ? 'WHATSAPP' : 'VIEWED'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.leadAreaText}>
                      📍 {item.citizenArea || 'Kurnool City'} {item.citizenGender ? `• ${item.citizenGender}` : ''}
                    </Text>
                    {item.citizenPhone ? (
                      <Text style={styles.leadPhoneText}>📞 +91 {item.citizenPhone}</Text>
                    ) : null}
                  </View>
                  {item.citizenPhone ? (
                    <View style={{ flexDirection: 'row', gap: 6, marginLeft: 8 }}>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${item.citizenPhone}`).catch(() => {})}
                        style={[styles.leadCallBtn, { backgroundColor: '#0D9488' }]}
                      >
                        <Ionicons name="call" size={13} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          const cleanLead = String(item.citizenPhone || '').replace(/\D/g, '').slice(-10);
                          if (!cleanLead) return;
                          const msg = encodeURIComponent('Hello, thank you for checking out my services on Kurnool One! How can I assist you?');
                          Linking.openURL(`https://wa.me/91${cleanLead}?text=${msg}`).catch(() => {});
                        }}
                        style={styles.leadWaBtn}
                      >
                        <Ionicons name="logo-whatsapp" size={13} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))}

            {leadsHasMore && (
              <TouchableOpacity
                onPress={handleLoadMoreLeads}
                disabled={loadingMoreLeads}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#F0FDFA',
                  paddingVertical: 10,
                  borderRadius: 10,
                  gap: 6,
                  borderWidth: 1,
                  borderColor: '#99F6E4',
                  marginTop: 4,
                  opacity: loadingMoreLeads ? 0.6 : 1,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0D9488' }}>
                  {loadingMoreLeads
                    ? (language === 'en' ? 'Loading more...' : 'లోడ్ అవుతోంది...')
                    : (language === 'en' ? 'Load More Leads →' : 'మరిన్ని లీడ్స్ లోడ్ చేయండి →')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Rates & Fees Card */}
        <View style={styles.ratesCard}>
          <Text style={styles.ratesCardTitle}>Upfront Client Rates</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Visiting / Base Fee</Text>
              <TextInput
                style={styles.textInput}
                value={visitingCharges}
                onChangeText={setVisitingCharges}
                placeholder="e.g. ₹150 or ₹500"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Hourly / Package Rate</Text>
              <TextInput
                style={styles.textInput}
                value={hourlyRate}
                onChangeText={setHourlyRate}
                placeholder="e.g. ₹250/hr"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
        </View>

        {/* Profile Details Form */}
        <Text style={styles.sectionHeader}>Profile Details</Text>

        {/* Profile Photo / Avatar */}
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Profile Photo / Avatar</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 }}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: '#0D9488' }} />
            ) : (
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="person" size={32} color="#0D9488" />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                onPress={pickAndUploadAvatar}
                disabled={uploadingAvatar}
                style={{ backgroundColor: '#0D9488', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
              >
                {uploadingAvatar ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                      {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                Free-style crop with camera or gallery upload.
              </Text>
            </View>
          </View>

          {/* 4 Additional Portfolio Photos (Standard & Elite Accounts) */}
          <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F172A' }}>
                  Work Portfolio Gallery ({portfolioPhotos.length}/4)
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  {planMeta.isPaidActive
                    ? 'Add up to 4 additional photos of your work & projects'
                    : 'Included with Standard Pro & Elite Pro accounts (syncs automatically)'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {!planMeta.isPaidActive && (
                  <View
                    style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#FDE68A' }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#B45309' }}>STANDARD+</Text>
                  </View>
                )}
                <TouchableOpacity
                  onPress={() => setShowPortfolioManagerModal(true)}
                  style={{ backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>Manage All →</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Modal visible={showPortfolioManagerModal} animationType="slide" onRequestClose={() => setShowPortfolioManagerModal(false)}>
              <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>Work Portfolio ({portfolioPhotos.length}/4)</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>Add or remove work showcase photos</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {portfolioPhotos.length < 4 && (
                      <TouchableOpacity onPress={pickAndUploadPortfolioPhoto} disabled={uploadingPortfolio} style={{ backgroundColor: '#0D9488', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+ Add</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => setShowPortfolioManagerModal(false)} style={{ padding: 6 }}>
                      <Ionicons name="close" size={24} color="#0F172A" />
                    </TouchableOpacity>
                  </View>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {portfolioPhotos.length === 0 ? (
                    <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', width: '100%', paddingVertical: 40 }}>No portfolio photos uploaded yet.</Text>
                  ) : (
                    portfolioPhotos.map((url, idx) => (
                      <View key={idx} style={{ width: '47%', aspectRatio: 1.2, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#CBD5E1', position: 'relative' }}>
                        <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} />
                        <TouchableOpacity onPress={() => handleRemovePortfolioPhoto(idx)} style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(220,38,38,0.9)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </ScrollView>
              </SafeAreaView>
            </Modal>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {portfolioPhotos.map((url, idx) => (
                <View key={idx} style={{ width: 68, height: 68, borderRadius: 12, overflow: 'hidden', position: 'relative', borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} />
                  <TouchableOpacity
                    onPress={() => handleRemovePortfolioPhoto(idx)}
                    style={{ position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(220,38,38,0.9)', width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' }}
                  >
                    <Ionicons name="close" size={12} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
              {portfolioPhotos.length < 4 && (
                <TouchableOpacity
                  onPress={pickAndUploadPortfolioPhoto}
                  disabled={uploadingPortfolio}
                  style={{
                    width: 68, height: 68, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed',
                    borderColor: planMeta.isPaidActive ? '#0D9488' : '#CBD5E1',
                    backgroundColor: planMeta.isPaidActive ? '#F0FDFA' : '#F8FAFC',
                    justifyContent: 'center', alignItems: 'center',
                  }}
                >
                  {uploadingPortfolio ? (
                    <ActivityIndicator size="small" color="#0D9488" />
                  ) : (
                    <>
                      <Ionicons name={planMeta.isPaidActive ? 'add-circle' : 'lock-closed'} size={22} color={planMeta.isPaidActive ? '#0D9488' : '#94A3B8'} />
                      <Text style={{ fontSize: 9, fontWeight: '700', color: planMeta.isPaidActive ? '#0D9488' : '#94A3B8', marginTop: 2 }}>
                        {planMeta.isPaidActive ? 'Add Photo' : 'Standard+'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Full Name / Professional Handle *</Text>
          <TextInput
            style={styles.textInput}
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Dr. Srinivas Rao"
            placeholderTextColor="#94A3B8"
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Call Phone *</Text>
            <TextInput
              style={styles.textInput}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="9848012345"
              placeholderTextColor="#94A3B8"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>WhatsApp Bookings</Text>
            <TextInput
              style={styles.textInput}
              value={whatsapp}
              onChangeText={setWhatsapp}
              keyboardType="phone-pad"
              placeholder="9848012345"
              placeholderTextColor="#94A3B8"
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Experience in Years</Text>
          <TextInput
            style={styles.textInput}
            value={experienceYears}
            onChangeText={setExperienceYears}
            keyboardType="numeric"
            placeholder="e.g. 5"
            placeholderTextColor="#94A3B8"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Service Localities in Kurnool</Text>
          <TextInput
            style={styles.textInput}
            value={serviceAreas}
            onChangeText={setServiceAreas}
            placeholder="e.g. Camp Area, C-Camp, All Kurnool"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* Social Links */}
        <Text style={styles.sectionHeader}>Social & Portfolio Channels (All Optional)</Text>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Instagram Handle / URL (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={instagramUrl}
            onChangeText={setInstagramUrl}
            placeholder="https://instagram.com/your_handle"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>YouTube Channel URL (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={youtubeUrl}
            onChangeText={setYoutubeUrl}
            placeholder="https://youtube.com/@channel"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Facebook Profile URL (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={facebookUrl}
            onChangeText={setFacebookUrl}
            placeholder="https://facebook.com/your_profile"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Personal Website / Portfolio (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={websiteUrl}
            onChangeText={setWebsiteUrl}
            placeholder="https://yourportfolio.com"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>LinkedIn Profile (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={linkedinUrl}
            onChangeText={setLinkedinUrl}
            placeholder="https://linkedin.com/in/yourprofile"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formGroup}>
          <BusinessHoursSelector
            value={operatingHours}
            onChange={(newSchedule) => setOperatingHours(newSchedule)}
            title={language === 'en' ? 'Working Hours / Availability' : 'పనివేళలు / లభ్యత'}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>About Expertise & Qualifications</Text>
          <TextInput
            style={[styles.textInput, { height: 90, textAlignVertical: 'top' }]}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            placeholder="Describe your qualifications, past projects, awards, and specialties..."
            placeholderTextColor="#94A3B8"
          />
        </View>

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSaveProfile}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save & Publish Changes</Text>
          )}
        </TouchableOpacity>

        {/* ─── DANGER ZONE: DELETE PROFESSIONAL PROFILE ─── */}
        <View style={{ marginTop: 32, padding: 16, backgroundColor: '#FEF2F2', borderRadius: 16, borderWidth: 1, borderColor: '#FEE2E2' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#DC2626', marginBottom: 4 }}>
            {language === 'en' ? 'Delete Professional Profile' : 'వృత్తి ప్రొఫైల్‌ను తొలగించండి'}
          </Text>
          <Text style={{ fontSize: 12, color: '#991B1B', lineHeight: 18, marginBottom: 14 }}>
            {language === 'en'
              ? 'Permanently delete your professional listing from Kurnool One. This action cannot be undone.'
              : 'కర్నూలు వన్ నుండి మీ ప్రొఫైల్‌ను శాశ్వతంగా తొలగిస్తుంది. ఈ చర్యను రద్దు చేయలేరు.'}
          </Text>
          <TouchableOpacity
            onPress={handleDeleteProListing}
            style={{ backgroundColor: '#DC2626', paddingVertical: 12, borderRadius: 10, alignItems: 'center' }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
              {language === 'en' ? '🗑️ Permanently Delete My Profile' : '🗑️ నా ప్రొఫైల్‌ను తొలగించు'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ─── OFFER MODAL ────────────────────────────────────────────────── */}
      <Modal visible={offerModalVisible && !showDatePicker} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setOfferModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { maxHeight: '88%', paddingBottom: 32 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>Post Special Service Offer</Text>
              <TouchableOpacity onPress={() => setOfferModalVisible(false)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Offer Headline *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Free Inspection on AC Servicing"
              maxLength={100}
              value={offerTitle}
              onChangeText={setOfferTitle}
            />

            <Text style={styles.label}>Discount Tag *</Text>
            <TextInput
              style={[styles.input, { marginBottom: 8 }]}
              placeholder="e.g. FREE VISIT or 20% OFF"
              maxLength={40}
              value={discountTag}
              onChangeText={setDiscountTag}
            />

            {/* Quick Discount Suggestions (wrapping chips immediately under Discount Tag) */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {[
                'FREE INSPECTION',
                'FREE VISIT',
                'FLAT 20% OFF',
                'FLAT 10% OFF',
                '₹100 OFF',
                'FIRST SERVICE DEAL',
                'FREE CONSULTATION',
                'FESTIVAL SPECIAL',
              ].map((chip) => (
                <TouchableOpacity
                  key={chip}
                  onPress={() => setDiscountTag(chip)}
                  style={{
                    backgroundColor: discountTag === chip ? '#0F766E' : '#F0FDFA',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: discountTag === chip ? '#0F766E' : '#99F6E4',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: discountTag === chip ? '#FFFFFF' : '#0F766E' }}>
                    {chip}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Offer Price (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. ₹299 (leave blank if not applicable)"
              maxLength={30}
              value={offerPrice}
              onChangeText={setOfferPrice}
            />

            <Text style={styles.label}>Offer Validity Period (Valid Until) *</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {[3, 7, 15, 30].map(days => (
                <TouchableOpacity
                  key={days}
                  onPress={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + days);
                    d.setHours(23, 59, 59, 999);
                    setValidUntilDate(d);
                    setSelectedValidityDays(days);
                    setValidUntil(getExpiryDateStr(days));
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 8,
                    backgroundColor: selectedValidityDays === days ? '#0D9488' : '#F1F5F9',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: selectedValidityDays === days ? '#0D9488' : '#CBD5E1',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selectedValidityDays === days ? '#FFFFFF' : '#475569',
                    }}
                  >
                    {days} Days
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#F0FDFA',
                borderWidth: 1,
                borderColor: '#99F6E4',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                marginBottom: 14,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="calendar" size={18} color="#0D9488" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: validUntil ? '#0F766E' : '#64748B' }}>
                  {validUntil || 'Select Expiry Date...'}
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488' }}>Pick Date ▼</Text>
            </TouchableOpacity>

            <Text style={styles.label}>Deal Photos (Up to 2)</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              {offerImages.map((uri, idx) => (
                <View key={idx} style={styles.offerThumbnailWrap}>
                  <Image source={{ uri }} style={styles.offerThumbnailImg} />
                  <TouchableOpacity
                    onPress={() => handleRemoveOfferImage(idx)}
                    style={styles.removeThumbnailBtn}
                  >
                    <Ionicons name="close" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}

              {offerImages.length < 2 && (
                <TouchableOpacity
                  onPress={handlePickOfferImage}
                  style={styles.addOfferPhotoBtn}
                >
                  <Ionicons name="camera-outline" size={24} color="#0D9488" />
                  <Text style={[styles.addOfferPhotoText, { color: '#0D9488' }]}>
                    {offerImages.length === 0 ? '+ Add Photo' : '+ 2nd Photo'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={handlePublishOffer}
              disabled={publishingOffer}
              style={[styles.saveBtn, { backgroundColor: '#0D9488', marginTop: 6 }]}
            >
              {publishingOffer ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Publish to Offers Tab</Text>
              )}
            </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <CalendarDatePickerModal
        visible={showDatePicker}
        selectedDate={validUntilDate}
        onClose={() => setShowDatePicker(false)}
        onSelectDate={(date) => {
          const endOfDay = new Date(date);
          endOfDay.setHours(23, 59, 59, 999);
          setValidUntilDate(endOfDay);
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          setValidUntil(`Valid till ${date.getDate()} ${months[date.getMonth()]}, ${date.getFullYear()}`);
          setSelectedValidityDays(0);
        }}
      />

      {/* ─── POST ITEM TO LOCAL MARKET MODAL ───────────────────────── */}
      <Modal visible={bazaarModalVisible} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setBazaarModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { maxHeight: '88%', paddingBottom: 28 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <View>
                <Text style={styles.modalTitle}>📦 List Service / Tool Item</Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>Showcase items or packages in Local Market</Text>
              </View>
              <TouchableOpacity onPress={() => setBazaarModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Item / Package Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Full Home AC Gas Refill + Service"
                value={bazaarTitle}
                onChangeText={setBazaarTitle}
              />

              <Text style={styles.label}>Price (₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. ₹1,499"
                value={bazaarPrice}
                onChangeText={setBazaarPrice}
              />

              <Text style={styles.label}>Category</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Tools & Equipment, Spares, Service Package"
                value={bazaarCategory}
                onChangeText={setBazaarCategory}
              />

              <Text style={styles.label}>Description / Details</Text>
              <TextInput
                style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
                placeholder="Describe what is included, warranty, or availability..."
                multiline
                value={bazaarDescription}
                onChangeText={setBazaarDescription}
              />

              <Text style={styles.label}>Photos (Up to 3)</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                {bazaarImages.map((uri, idx) => (
                  <View key={idx} style={styles.offerThumbnailWrap}>
                    <Image source={{ uri }} style={styles.offerThumbnailImg} />
                    <TouchableOpacity
                      onPress={() => setBazaarImages(prev => prev.filter((_, i) => i !== idx))}
                      style={styles.removeThumbnailBtn}
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
                {bazaarImages.length < 3 && (
                  <TouchableOpacity
                    onPress={handlePickBazaarImage}
                    style={styles.addOfferPhotoBtn}
                  >
                    <Ionicons name="camera-outline" size={24} color="#0D9488" />
                    <Text style={[styles.addOfferPhotoText, { color: '#0D9488' }]}>+ Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={handlePublishBazaarItem}
                disabled={publishingBazaar}
                style={[styles.saveBtn, { backgroundColor: '#0D9488', marginTop: 8 }]}
              >
                {publishingBazaar ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Publish to Local Market</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── SWITCH PROFESSIONAL PROFILE PICKER MODAL ────────────────── */}
      <Modal visible={showProfilePicker} transparent statusBarTranslucent animationType="fade" onRequestClose={() => setShowProfilePicker(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>
                {language === 'en' ? 'Select Professional Profile' : 'వృత్తి ప్రొఫైల్‌ను ఎంచుకోండి'}
              </Text>
              <TouchableOpacity onPress={() => setShowProfilePicker(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {allProfiles.map((p) => {
                const isCurrent = p.id === profile?.id;
                const pMeta = getProfessionalPlanMeta(p);
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      setShowProfilePicker(false);
                      populateProfessionalFields(p);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderRadius: 14,
                      backgroundColor: isCurrent ? '#F0FDFA' : '#F8FAFC',
                      borderWidth: 1,
                      borderColor: isCurrent ? '#0D9488' : '#E2E8F0',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isCurrent ? '#0F766E' : '#0F172A' }}>
                          {p.fullName}
                        </Text>
                        <View style={{ backgroundColor: pMeta.badgeBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: pMeta.badgeColor }}>
                            {pMeta.shortBadge}
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                        {p.category} • {Array.isArray(p.serviceAreas) ? p.serviceAreas.join(', ') : (p.serviceAreas || 'Kurnool')}
                      </Text>
                    </View>
                    {isCurrent && <Ionicons name="checkmark-circle" size={20} color="#0D9488" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── ALL LEADS MODAL ─────────────────────────────────────── */}
      <Modal visible={showAllLeadsModal} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setShowAllLeadsModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { maxHeight: '80%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <View>
                <Text style={styles.modalTitle}>
                  {language === 'en' ? 'All Client Leads' : 'అన్ని క్లయింట్ లీడ్స్'} ({leads.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  {language === 'en' ? 'Chronological list with most recent inquiries on top' : 'ఇటీవలి విచారణలు పైభాగంలో ఉంటాయి'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowAllLeadsModal(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 8 }}>
              <View style={{ gap: 10, paddingBottom: 20 }}>
                {[...leads]
                  .sort((a, b) => {
                    const tA = (a as any).createdAt?.toMillis ? (a as any).createdAt.toMillis() : new Date((a as any).createdAt || 0).getTime();
                    const tB = (b as any).createdAt?.toMillis ? (b as any).createdAt.toMillis() : new Date((b as any).createdAt || 0).getTime();
                    return tB - tA;
                  })
                  .map((item, idx) => (
                    <View key={item.id || idx} style={styles.leadCard}>
                      <View style={[
                        styles.leadIconWrap,
                        { backgroundColor: item.actionType === 'call' ? '#ECFDF5' : item.actionType === 'whatsapp' ? '#F0FDF4' : '#EFF6FF' }
                      ]}>
                        <Ionicons
                          name={item.actionType === 'call' ? 'call' : item.actionType === 'whatsapp' ? 'logo-whatsapp' : 'eye'}
                          size={16}
                          color={item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#0D9488'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text style={styles.leadCitizenName}>{item.citizenName || 'Kurnool Resident'}</Text>
                          <View style={[
                            styles.leadBadge,
                            { backgroundColor: item.actionType === 'call' ? '#ECFDF5' : item.actionType === 'whatsapp' ? '#F0FDF4' : '#EFF6FF' }
                          ]}>
                            <Text style={[
                              styles.leadBadgeText,
                              { color: item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#0D9488' }
                            ]}>
                              {item.actionType === 'call' ? 'CALL' : item.actionType === 'whatsapp' ? 'WHATSAPP' : 'VIEWED'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.leadAreaText}>
                          📍 {item.citizenArea || 'Kurnool City'} {item.citizenGender ? `• ${item.citizenGender}` : ''}
                        </Text>
                        {item.citizenPhone ? (
                          <Text style={styles.leadPhoneText}>📞 +91 {item.citizenPhone}</Text>
                        ) : null}
                      </View>
                      {item.citizenPhone ? (
                        <View style={{ flexDirection: 'row', gap: 6, marginLeft: 8 }}>
                          <TouchableOpacity
                            onPress={() => Linking.openURL(`tel:${item.citizenPhone}`).catch(() => {})}
                            style={[styles.leadCallBtn, { backgroundColor: '#0D9488' }]}
                          >
                            <Ionicons name="call" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              const cleanLead = String(item.citizenPhone || '').replace(/\D/g, '').slice(-10);
                              if (!cleanLead) return;
                              const msg = encodeURIComponent('Hello, thank you for checking out my services on Kurnool One! How can I assist you?');
                              Linking.openURL(`https://wa.me/91${cleanLead}?text=${msg}`).catch(() => {});
                            }}
                            style={styles.leadWaBtn}
                          >
                            <Ionicons name="logo-whatsapp" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  ))}
                {leadsHasMore && (
                  <TouchableOpacity
                    onPress={handleLoadMoreLeads}
                    disabled={loadingMoreLeads}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#F0FDFA',
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#99F6E4',
                      marginTop: 8,
                      opacity: loadingMoreLeads ? 0.6 : 1,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0F766E' }}>
                      {loadingMoreLeads ? 'Loading more...' : 'Load More Leads'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  loadingText: { marginTop: 12, fontSize: 13, color: '#64748B', fontWeight: '600' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  headerSub: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  scrollContent: { padding: 16, paddingBottom: 60 },
  analyticsCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 14,
  },
  analyticsTitle: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#CCFBF1',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12,
  },
  verifiedBadgeText: { fontSize: 10, fontWeight: '800', color: '#0D9488' },
  metricBox: {
    flex: 1, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10,
    alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9',
  },
  metricValue: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 4 },
  metricLabel: { fontSize: 9, color: '#64748B', fontWeight: '700', marginTop: 2 },
  planBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#99F6E4',
    padding: 12, borderRadius: 14, marginBottom: 16,
  },
  planBannerTitle: { fontSize: 12, fontWeight: '800', color: '#0F766E' },
  planBannerSub: { fontSize: 10, color: '#115E59', marginTop: 1 },
  ratesCard: {
    backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#CCFBF1',
    padding: 14, borderRadius: 14, marginBottom: 16,
  },
  ratesCardTitle: { fontSize: 12, fontWeight: '800', color: '#0F766E', marginBottom: 10 },
  sectionHeader: {
    fontSize: 13, fontWeight: '800', color: '#334155',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 4,
  },
  formGroup: { marginBottom: 12 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 5 },
  textInput: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 14, color: '#0F172A',
  },
  saveBtn: {
    backgroundColor: '#0D9488', paddingVertical: 15, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginTop: 16,
    shadowColor: '#0D9488', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  emptyContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  emptyIconWrap: {
    width: 90, height: 90, borderRadius: 45, backgroundColor: '#F0FDFA',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  emptySub: {
    fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 18, marginBottom: 24,
  },
  createBtn: {
    backgroundColor: '#0D9488', paddingHorizontal: 20, paddingVertical: 14,
    borderRadius: 14,
  },
  createBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  emptyLeadsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyLeadsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
    marginBottom: 4,
  },
  emptyLeadsSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
  leadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  leadIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  leadCitizenName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  leadBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  leadBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  leadAreaText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  leadPhoneText: {
    fontSize: 11,
    color: '#0D9488',
    fontWeight: '700',
    marginTop: 2,
  },
  leadCallBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadWaBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerCtaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#C2410C',
    borderWidth: 2,
    borderColor: '#FB923C',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
    gap: 12,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  offerCtaTitle: { fontSize: 14, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.3 },
  offerCtaSub: { fontSize: 11.5, color: '#FFEDD5', marginTop: 2, lineHeight: 16 },
  offerCtaBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  offerCtaBtnText: {
    color: '#C2410C',
    fontWeight: '900',
    fontSize: 13,
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  label: { fontSize: 11, fontWeight: '700', color: '#374151', textTransform: 'uppercase', marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: '#111827', marginBottom: 14,
  },
  offerThumbnailWrap: {
    width: 76,
    height: 76,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  offerThumbnailImg: {
    width: '100%',
    height: '100%',
  },
  removeThumbnailBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addOfferPhotoBtn: {
    width: 76,
    height: 76,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#99F6E4',
    borderStyle: 'dashed',
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addOfferPhotoText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  proUpgradeBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  proUpgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  upgradePlanOption: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  upgradePlanOptionActive: {
    backgroundColor: '#F0FDFA',
    borderColor: '#0D9488',
  },
  upgradePlanName: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  upgradePriceBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  upgradePriceText: { fontSize: 12, fontWeight: '900', color: '#0D9488' },
  upgradePerk: { fontSize: 11, color: '#475569' },
  proceedUpgradeBtn: {
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  proceedUpgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
