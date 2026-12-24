import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  Alert, ActivityIndicator, StyleSheet, Modal, Linking, Image, StatusBar, BackHandler,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import {
  MASTER_CATEGORIES,
  fetchMyBusinesses,
  updateBusinessProfile,
  createBusinessOffer,
  fetchOffersByEntity,
  deleteBusinessOffer,
  uploadBusinessLogo,
  uploadBusinessCover,
  uploadOfferImage,
  fetchMyLeadsPage,
  deleteBusiness,
  createMarketplaceItem,
  fetchMyMarketplaceItems,
  updateMarketplaceItem,
  deleteMarketplaceItem,
  recordSubscriptionPayment,
  BusinessItem,
  LeadItem,
  MarketplaceItem,
  OfferItem,
} from '../services/directoryService';
import TierFeaturesAccordion from '../components/TierFeaturesAccordion';
import PlayBillingUpgradeCard from '../components/PlayBillingUpgradeCard';
import { PLAY_BILLING_ENABLED } from '../config/playBilling';

const getBusinessPlanMeta = (b: BusinessItem | null) => {
  if (!b) {
    return {
      tierKey: 'free' as const,
      isPaidActive: false,
      isFeatured: false,
      isExpired: false,
      badgeLabel: '🆓 FREE BASIC',
      shortBadge: 'FREE',
      badgeBg: '#F1F5F9',
      badgeColor: '#475569',
      heroPillBg: 'rgba(255,255,255,0.2)',
      planTitle: '🆓 Basic Merchant Listing (Free)',
      planDesc: 'Includes storefront profile, Direct Call button, address & timings. Active visibility tiers sync automatically to your account.',
      maxProducts: 0,
    };
  }
  const isExpired = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < Date.now() : false;
  const tier = String(b.tier || '').toLowerCase();
  const planId = String(b.planId || '').toLowerCase();
  const isFeaturedRaw =
    tier === 'featured' ||
    tier === 'premium' ||
    planId === 'biz_premium' ||
    planId === 'premium' ||
    planId === 'yearly';
  const isStandardRaw =
    !isFeaturedRaw &&
    (b.paymentStatus === 'paid' ||
      tier === 'standard' ||
      planId === 'biz_standard' ||
      planId === 'verified' ||
      planId === 'half_yearly');

  if (isExpired && (isFeaturedRaw || isStandardRaw)) {
    return {
      tierKey: 'expired' as const,
      isPaidActive: false,
      isFeatured: false,
      isExpired: true,
      badgeLabel: '⚠️ PLAN EXPIRED',
      shortBadge: 'EXPIRED',
      badgeBg: '#FEE2E2',
      badgeColor: '#B91C1C',
      heroPillBg: '#DC2626',
      planTitle: '⚠️ Listing Plan Expired',
      planDesc: 'Extended tier perks (WhatsApp, Live Leads, Offers, Products) are currently paused. Any active plan on your account syncs automatically.',
      maxProducts: 0,
    };
  }
  if (isFeaturedRaw) {
    return {
      tierKey: 'featured' as const,
      isPaidActive: true,
      isFeatured: true,
      isExpired: false,
      badgeLabel: '👑 PREMIUM FEATURED',
      shortBadge: '👑 FEATURED',
      badgeBg: '#FEF3C7',
      badgeColor: '#B45309',
      heroPillBg: '#D97706',
      planTitle: '👑 Premium Featured Listing (1 Year)',
      planDesc: 'Gold Crown, #1 Priority Rank, Homepage Spotlight, Live Leads, Unlimited Offers & up to 50 Local Market Items.',
      maxProducts: 50,
    };
  }
  if (isStandardRaw) {
    return {
      tierKey: 'standard' as const,
      isPaidActive: true,
      isFeatured: false,
      isExpired: false,
      badgeLabel: '☑️ STANDARD LISTING',
      shortBadge: '☑️ STANDARD',
      badgeBg: '#DBEAFE',
      badgeColor: '#1D4ED8',
      heroPillBg: '#2563EB',
      planTitle: '☑️ Standard Listing (6 Months)',
      planDesc: 'Blue Tick Badge, Call + WhatsApp + Maps, Live Customer Leads, Offers & up to 15 Local Market Items.',
      maxProducts: 15,
    };
  }
  return {
    tierKey: 'free' as const,
    isPaidActive: false,
    isFeatured: false,
    isExpired: false,
    badgeLabel: '🆓 FREE BASIC',
    shortBadge: 'FREE',
    badgeBg: '#F1F5F9',
    badgeColor: '#475569',
    heroPillBg: 'rgba(255,255,255,0.2)',
    planTitle: '🆓 Basic Merchant Listing (Free)',
    planDesc: 'Includes storefront profile, Direct Call button, address & timings. Active visibility tiers sync automatically to your account.',
    maxProducts: 0,
  };
};
import { auth, db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BusinessHoursSelector, { OperatingHoursSchedule } from '../components/BusinessHoursSelector';
import { CalendarDatePickerModal } from '../components/CalendarDatePickerModal';
import { pickImageWithFreeStyleCrop } from '../utils/imageUploadHelper';
import { summarizeOperatingHours } from '../utils/workingHoursHelper';

export default function ManageBusinessScreen({ navigation, route }: any) {
  const { language } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<BusinessItem | null>(null);
  const [allBusinesses, setAllBusinesses] = useState<BusinessItem[]>([]);
  const [showShopPicker, setShowShopPicker] = useState(false);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [leadsCursor, setLeadsCursor] = useState<any>(null);
  const [leadsHasMore, setLeadsHasMore] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);
  const [showAllLeadsModal, setShowAllLeadsModal] = useState(false);

  // Edit fields
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [timing, setTiming] = useState('');
  const [operatingHours, setOperatingHours] = useState<any>({
    monday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    tuesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    wednesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    thursday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    friday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    saturday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
    sunday: { closed: false, open: '10:00 AM', close: '08:00 PM' },
  });
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [website, setWebsite] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [facebook, setFacebook] = useState('');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [showGalleryManagerModal, setShowGalleryManagerModal] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);

  const toggleAmenity = (name: string) => {
    setSelectedAmenities(prev =>
      prev.includes(name) ? prev.filter(a => a !== name) : [...prev, name]
    );
  };

  const handleDeleteBusinessListing = () => {
    Alert.alert(
      language === 'en' ? 'Delete Business Listing?' : 'వ్యాపార జాబితాను తొలగించాలా?',
      language === 'en'
        ? `Are you sure you want to permanently delete "${business?.name_en}"? All offers, ratings, and customer leads will be removed.`
        : `"${business?.name_en}" వివరాలను శాశ్వతంగా తొలగించాలనుకుంటున్నారా?`,
      [
        { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
        {
          text: language === 'en' ? 'Yes, Delete' : 'అవును, తొలగించు',
          style: 'destructive',
          onPress: async () => {
            try {
              if (business?.id) {
                await deleteBusiness(business.id);
                Alert.alert(
                  language === 'en' ? 'Deleted' : 'తొలగించబడింది',
                  language === 'en' ? 'Your business listing has been removed.' : 'మీ వ్యాపార జాబితా తొలగించబడింది.',
                  [{ text: 'OK', onPress: () => navigation.navigate('Main') }]
                );
              }
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete business');
            }
          },
        },
      ]
    );
  };

  // Offer Modal
  const [offerModalVisible, setOfferModalVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [validUntilDate, setValidUntilDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    d.setHours(23, 59, 59, 999);
    return d;
  });
  const [offerTitle, setOfferTitle] = useState('');
  const [discountTag, setDiscountTag] = useState('FLAT 20% OFF');
  const [offerPrice, setOfferPrice] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [publishingOffer, setPublishingOffer] = useState(false);
  const [offerImages, setOfferImages] = useState<string[]>([]);

  // Bazaar Product Posting State
  const [bazaarModalVisible, setBazaarModalVisible] = useState(false);
  const [showOffersManagerModal, setShowOffersManagerModal] = useState(false);
  const [showProductsManagerModal, setShowProductsManagerModal] = useState(false);
  const [myBazaarItems, setMyBazaarItems] = useState<MarketplaceItem[]>([]);
  const [myOffers, setMyOffers] = useState<OfferItem[]>([]);
  const [bazaarTitle, setBazaarTitle] = useState('');
  const [bazaarPrice, setBazaarPrice] = useState('');
  const [bazaarCategory, setBazaarCategory] = useState('');
  const [bazaarDescription, setBazaarDescription] = useState('');
  const [bazaarImages, setBazaarImages] = useState<string[]>([]);
  const [publishingBazaar, setPublishingBazaar] = useState(false);

  const selectedBusinessIdRef = useRef<string | undefined>(route?.params?.businessId);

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
        if (showShopPicker) { setShowShopPicker(false); return true; }
        return false; // Allow native Android stack back navigation
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [showOffersManagerModal, showProductsManagerModal, offerModalVisible, bazaarModalVisible, showAllLeadsModal, showShopPicker])
  );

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
        } catch {}
      }

      const list = await fetchMyBusinesses(uid);
      setAllBusinesses(list);

      let b: BusinessItem | null = null;
      const preferredId = selectedBusinessIdRef.current || route?.params?.businessId;
      if (preferredId) {
        b = list.find(item => item.id === preferredId) || null;
        if (!b) {
          try {
            const docSnap = await getDoc(doc(db, 'businesses', preferredId));
            if (docSnap.exists()) {
              const bizData = docSnap.data();
              if (bizData.ownerUid === uid) {
                b = { id: docSnap.id, ...bizData } as BusinessItem;
              }
            }
          } catch (fetchErr) {
            console.warn('Direct fetch error:', fetchErr);
          }
        }
      }

      if (!b && list && list.length > 0) {
        b = list[0];
      }

      if (b) {
        selectedBusinessIdRef.current = b.id;
        await populateBusinessFields(b, uid);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const populateBusinessFields = async (b: BusinessItem, uid?: string) => {
    selectedBusinessIdRef.current = b.id;
    setBusiness(b);
    setPhone(b.phone || '');
    setWhatsapp(b.whatsapp || '');
    setTiming(b.timing || '');
    if (b.operatingHours) {
      setOperatingHours(b.operatingHours);
    }
    setAddress(b.address || '');
    setLandmark(b.landmark || '');
    setWebsite(b.website || '');
    setGoogleMapsUrl(b.googleMapsUrl || '');
    setFacebook(b.socialLinks?.facebook || '');
    setInstagram(b.socialLinks?.instagram || '');
    setYoutube(b.socialLinks?.youtube || '');
    setLinkedin(b.socialLinks?.linkedin || '');
    setDescription(b.description_en || '');
    setLogoUrl(b.logoUrl || '');
    setCoverImageUrl(b.coverImage || b.bannerUrl || (b.images && b.images[0]) || '');
    const allImgs = Array.isArray(b.images) && b.images.length > 0 ? b.images : Array.isArray(b.galleryUrls) ? b.galleryUrls : [];
    setGalleryPhotos(allImgs);
    setSelectedAmenities(Array.isArray(b.amenities) ? b.amenities : []);

    const isExpired = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < Date.now() : false;
    const isPaid = !isExpired && (
      b.tier === 'featured' || b.tier === 'standard' ||
      b.paymentStatus === 'paid' ||
      b.planId === 'yearly' || b.planId === 'premium' || (b.planId as string) === 'biz_premium' || (b.planId as string) === 'biz_standard'
    );
    if (isPaid) {
      const leadsRes = await fetchMyLeadsPage(b.ownerUid || uid, b.id, 10, null);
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
        fetchMyMarketplaceItems(b.ownerUid || uid || '', b.id),
        fetchOffersByEntity(b.id),
      ]);
      setMyBazaarItems(mkt);
      setMyOffers(offs);
    } catch {}
  };

  const handleLoadMoreLeads = async () => {
    if (!business?.id || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const res = await fetchMyLeadsPage(business.ownerUid || auth.currentUser?.uid, business.id, 10, leadsCursor);
      setLeads((prev) => [...prev, ...res.leads]);
      setLeadsCursor(res.lastDoc);
      setLeadsHasMore(res.hasMore);
    } finally {
      setLoadingMoreLeads(false);
    }
  };

  const handlePickBazaarImage = async () => {
    try {
      const res = await pickImageWithFreeStyleCrop();
      if (res?.uri) {
        setBazaarImages(prev => [...prev, res.uri].slice(0, 3));
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to select product image');
    }
  };

  const handlePublishBazaarItem = async () => {
    if (!planMeta.isPaidActive) {
      Alert.alert(
        'Paid Tier Required',
        'Local Market product slots are available with active Standard (15 items) or Featured (50 items) business tiers.'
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
    if (!business || !bazaarTitle.trim() || !bazaarPrice.trim()) {
      Alert.alert('Required', 'Please enter product title and price');
      return;
    }
    setPublishingBazaar(true);
    try {
      let uploadedUrls: string[] = [];
      for (const uri of bazaarImages) {
        const url = await uploadOfferImage(uri);
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length === 0 && business.images && business.images.length > 0) {
        uploadedUrls.push(business.images[0]);
      }

      await createMarketplaceItem({
        title_en: bazaarTitle.trim(),
        price: bazaarPrice.trim().startsWith('₹') ? bazaarPrice.trim() : `₹${bazaarPrice.trim()}`,
        category: bazaarCategory || 'Other',
        description: bazaarDescription.trim() || `Available at ${business.name_en}. Contact store for purchase.`,
        sellerName: business.name_en,
        sellerPhone: business.phone,
        sellerWhatsapp: business.whatsapp || business.phone,
        sellerUid: business.ownerUid || auth.currentUser?.uid || '',
        area: business.area || 'Kurnool',
        condition: 'Brand New',
        imageUrl: uploadedUrls[0] || '',
        images: uploadedUrls,
        status: 'active',
        sourceType: 'business',
        businessId: business.id,
        businessName: business.name_en,
      });

      Alert.alert('Item Published!', 'Your listing is now visible in Local Market.');
      setBazaarTitle('');
      setBazaarPrice('');
      setBazaarDescription('');
      setBazaarImages([]);
      setBazaarModalVisible(false);
      const updated = await fetchMyMarketplaceItems(business.ownerUid || '', business.id);
      setMyBazaarItems(updated);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to list product in Local Market');
    } finally {
      setPublishingBazaar(false);
    }
  };

  const handleMarkSoldBazaar = async (item: MarketplaceItem) => {
    try {
      await updateMarketplaceItem(item.id, { status: item.status === 'sold' ? 'active' : 'sold' });
      const updated = await fetchMyMarketplaceItems(business?.ownerUid || '', business?.id);
      setMyBazaarItems(updated);
      Alert.alert('Updated', item.status === 'sold' ? 'Product marked as Active' : 'Product marked as SOLD');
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
            const updated = await fetchMyMarketplaceItems(business?.ownerUid || '', business?.id);
            setMyBazaarItems(updated);
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to delete listing');
          }
        },
      },
    ]);
  };

  const pickAndUploadLogo = async () => {
    if (!business) return;
    const res = await pickImageWithFreeStyleCrop();
    if (res?.uri) {
      setUploadingLogo(true);
      try {
        const url = await uploadBusinessLogo(res.uri);
        await updateBusinessProfile(business.id, { logoUrl: url });
        setLogoUrl(url);
        setBusiness(prev => (prev ? { ...prev, logoUrl: url } : null));
        Alert.alert('Success', 'Business logo updated successfully!');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload business logo');
      } finally {
        setUploadingLogo(false);
      }
    }
  };

  const pickAndUploadCover = async () => {
    if (!business) return;
    const res = await pickImageWithFreeStyleCrop();
    if (res?.uri) {
      setUploadingCover(true);
      try {
        const url = await uploadBusinessCover(res.uri);
        await updateBusinessProfile(business.id, { coverImage: url, bannerUrl: url });
        setCoverImageUrl(url);
        setBusiness(prev => (prev ? { ...prev, coverImage: url, bannerUrl: url } : null));
        Alert.alert('Success', 'Storefront cover image updated successfully!');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload cover image');
      } finally {
        setUploadingCover(false);
      }
    }
  };

  const pickAndUploadGalleryPhoto = async () => {
    if (!business) return;
    const planMeta = getBusinessPlanMeta(business);
    if (!planMeta.isPaidActive) {
      Alert.alert(
        language === 'en' ? 'Standard & Featured Account Perk' : 'స్టాండర్డ్ / ఫీచర్డ్ ఫీచర్',
        language === 'en'
          ? (PLAY_BILLING_ENABLED
              ? 'Free Basic accounts include 1 storefront photo. Upgrade to Standard or Featured via the Google Play upgrade card above to unlock 10-photo galleries.'
              : 'Free Basic accounts include 1 storefront photo. Extended 10-photo galleries are included with Standard & Featured accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
          : (PLAY_BILLING_ENABLED
              ? 'ఉచిత ఖాతాలో 1 ఫోటో ఉంటుంది. 10 ఫోటోల గ్యాలరీ కోసం పైన ఉన్న Google Play అప్‌గ్రేడ్ కార్డ్ ద్వారా స్టాండర్డ్ లేదా ఫీచర్డ్ ప్లాన్‌కు అప్‌గ్రేడ్ చేయండి.'
              : 'ఉచిత ఖాతాలో 1 ఫోటో ఉంటుంది. 10 ఫోటోల గ్యాలరీ స్టాండర్డ్ మరియు ఫీచర్డ్ ఖాతాలకు అందుబాటులో ఉంటుంది. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఇక్కడ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
        [{ text: language === 'en' ? 'OK' : 'సరే', style: 'cancel' }]
      );
      return;
    }

    if (galleryPhotos.length >= 10) {
      Alert.alert(language === 'en' ? 'Limit Reached' : 'పరిమితి ముగిసింది', 'You can upload up to 10 gallery photos.');
      return;
    }

    const res = await pickImageWithFreeStyleCrop();
    if (res?.uri) {
      setUploadingGallery(true);
      try {
        const url = await uploadBusinessCover(res.uri);
        const updated = [...galleryPhotos, url].slice(0, 10);
        await updateBusinessProfile(business.id, { images: updated, galleryUrls: updated });
        setGalleryPhotos(updated);
        setBusiness(prev => (prev ? { ...prev, images: updated, galleryUrls: updated } : null));
        Alert.alert('Success', 'Gallery photo added successfully!');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload photo');
      } finally {
        setUploadingGallery(false);
      }
    }
  };

  const handleRemoveGalleryPhoto = async (index: number) => {
    if (!business) return;
    const updated = galleryPhotos.filter((_, i) => i !== index);
    try {
      await updateBusinessProfile(business.id, { images: updated, galleryUrls: updated });
      setGalleryPhotos(updated);
      setBusiness(prev => (prev ? { ...prev, images: updated, galleryUrls: updated } : null));
    } catch {}
  };

  const handleSaveProfile = async () => {
    if (!business || saving) return;
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Address Required', 'Please enter your business street/area address.');
      return;
    }
    setSaving(true);
    try {
      let cleanWebsite = website.trim();
      if (cleanWebsite && !cleanWebsite.startsWith('http://') && !cleanWebsite.startsWith('https://')) {
        cleanWebsite = `https://${cleanWebsite}`;
      }
      const cleanWa = whatsapp.trim() ? whatsapp.replace(/[^0-9]/g, '').slice(-10) : cleanPhone;

      await updateBusinessProfile(business.id, {
        phone: cleanPhone,
        whatsapp: cleanWa,
        timing: summarizeOperatingHours(operatingHours, timing),
        operatingHours: operatingHours,
        address: address.trim().slice(0, 300),
        landmark: landmark.trim().slice(0, 150),
        website: cleanWebsite,
        googleMapsUrl: googleMapsUrl.trim(),
        socialLinks: {
          facebook: facebook.trim() || undefined,
          instagram: instagram.trim() || undefined,
          youtube: youtube.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
        },
        description_en: description.trim().slice(0, 2000),
        amenities: selectedAmenities,
      });

      Alert.alert('Success', 'Business details updated live on Kurnool One!');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update business');
    } finally {
      setSaving(false);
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
        '1st photo is 100% Free! You can attach a 2nd photo to highlight extra products, menus, or service details.',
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
      const res = await pickImageWithFreeStyleCrop();
      if (res?.uri) {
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
        'Publishing Hot Deals is available with active Standard or Featured business tiers.'
      );
      return;
    }
    if (!planMeta.isFeatured && myOffers.length >= 3) {
      Alert.alert(
        'Offer Limit Reached',
        'Standard tier allows up to 3 active offers at a time. Remove an existing offer to post a new one.'
      );
      return;
    }
    if (!business || !offerTitle.trim()) {
      Alert.alert('Required', 'Please enter an offer headline');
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
      } else if (business.images && business.images.length > 0) {
        uploadedUrls.push(business.images[0]);
      }

      await createBusinessOffer({
        title_en: offerTitle.trim(),
        description_en: `Exclusive offer from ${business.name_en}. Call or visit to redeem.`,
        discountText: discountTag.trim(),
        offerPrice: offerPrice.trim() ? (offerPrice.trim().startsWith('₹') ? offerPrice.trim() : `₹${offerPrice.trim()}`) : '',
        businessId: business.id,
        businessName: business.name_en,
        validUntil: validUntil.trim(),
        expiresAt: validUntilDate.toISOString(),
        bannerUrl: uploadedUrls[0] || '',
        images: uploadedUrls,
        phone: business.phone,
        category: business.categoryId,
        ownerUid: business.ownerUid || auth.currentUser?.uid || '',
      } as any);

      const updatedOffers = await fetchOffersByEntity(business.id).catch(() => myOffers);
      setMyOffers(updatedOffers);
      Alert.alert('Offer Published!', 'Your offer is now live on the Offers tab across Kurnool.');
      setOfferTitle('');
      setOfferPrice('');
      setValidUntil('');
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
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={handleBack} style={{ padding: 4 }}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>
            {language === 'en' ? 'Business Portal' : 'వ్యాపార పోర్టల్'}
          </Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={[styles.centerContainer, { flex: 1 }]}>
          <Ionicons name="business-outline" size={60} color="#9CA3AF" />
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginTop: 12 }}>
            No Business Registered
          </Text>
          <Text style={{ color: '#6B7280', textAlign: 'center', marginTop: 6, marginHorizontal: 30 }}>
            You have not registered any business listing on Kurnool One yet.
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('RegisterBusiness')}
            style={[styles.saveBtn, { marginTop: 20, paddingHorizontal: 24 }]}
          >
            <Text style={styles.saveBtnText}>+ Register Business Now</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const planMeta = getBusinessPlanMeta(business);
  const readableCategory =
    MASTER_CATEGORIES.find(c => c.id === business.categoryId)?.name_en ||
    (business as any).category ||
    (business.categoryId ? business.categoryId.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()) : 'Local Business');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      {/* Header */}
      <View style={styles.navBar}>
        <TouchableOpacity onPress={handleBack} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 8 }}>
          <Text style={styles.navTitle} numberOfLines={1}>
            {business.name_en || (language === 'en' ? 'My Business Portal' : 'నా వ్యాపార నిర్వహణ')}
          </Text>
          <Text style={{ fontSize: 11, color: '#6B7280' }} numberOfLines={1}>
            {readableCategory} • Kurnool
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {allBusinesses.length > 1 && (
            <TouchableOpacity
              onPress={() => setShowShopPicker(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 3,
                backgroundColor: '#EFF6FF',
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: '#BFDBFE',
              }}
            >
              <Ionicons name="swap-horizontal" size={13} color="#2563EB" />
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB' }}>
                {language === 'en' ? 'Switch' : 'మార్చు'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => navigation.navigate('BusinessDetail', { businessId: business.id })} style={{ padding: 4 }}>
            <Ionicons name="eye-outline" size={22} color="#2563EB" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {/* Business Hero Card */}
        <View style={styles.heroCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
            <View style={[styles.tierPill, { backgroundColor: planMeta.heroPillBg }]}>
              <Text style={styles.tierPillText}>
                {planMeta.badgeLabel}
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: '#DBEAFE', fontWeight: 'bold' }}>
              {business.planExpiresAt ? `Valid till: ${business.planExpiresAt}` : (planMeta.isPaidActive ? 'Active Plan' : 'Free Forever')}
            </Text>
          </View>
          <Text style={styles.heroTitle} numberOfLines={2}>{business.name_en}</Text>
          <Text style={styles.heroSub} numberOfLines={2}>📍 {business.address || 'Kurnool, Andhra Pradesh'}</Text>

          {/* Quick Action: Register Another Branch / Store */}
          <TouchableOpacity
            onPress={() => navigation.navigate('RegisterBusiness')}
            style={{
              marginTop: 12,
              paddingVertical: 8,
              paddingHorizontal: 12,
              backgroundColor: 'rgba(255,255,255,0.15)',
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.25)',
            }}
          >
            <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
              {language === 'en' ? '+ Register Another Store / Branch' : '+ మరొక దుకాణాన్ని నమోదు చేయండి'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Read-Only Account Tier Status Banner (Consumption-Only Play Compliant) */}
        <View style={styles.planStatusCard}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons
                name={planMeta.isFeatured ? 'ribbon' : planMeta.isPaidActive ? 'shield-checkmark' : 'information-circle'}
                size={16}
                color={planMeta.isFeatured ? '#D97706' : planMeta.isPaidActive ? '#2563EB' : '#64748B'}
              />
              <Text style={styles.planStatusTitle}>
                {planMeta.planTitle}
              </Text>
            </View>
            <Text style={styles.planStatusDesc}>
              {planMeta.planDesc}
            </Text>
          </View>
        </View>

        <TierFeaturesAccordion
          mode="business"
          activeTier={planMeta.isFeatured ? 'featured' : planMeta.isPaidActive ? 'standard' : 'free'}
          language={language}
        />

        <PlayBillingUpgradeCard
          targetType="business"
          targetId={business.id}
          language={language}
          autoPurchaseSku={route?.params?.autoPurchaseSku || null}
          onUpgraded={() => { void loadData(); }}
        />

        {/* Pending Activation Info Notice (Read-Only) */}
        {business.paymentStatus === 'unpaid' && (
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
                {language === 'en' ? 'Listing Pending Activation' : 'లిస్టింగ్ యాక్టివేషన్ పెండింగ్‌లో ఉంది'}
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: '#7F1D1D', lineHeight: 18 }}>
              {language === 'en'
                ? (PLAY_BILLING_ENABLED
                    ? 'This listing is currently awaiting activation. You can upgrade right now using the Google Play card above, or any active tier on your account will sync automatically.'
                    : 'This listing is currently awaiting account tier activation outside this app. Once active on your account, it syncs here automatically.')
                : (PLAY_BILLING_ENABLED
                    ? 'ఈ లిస్టింగ్ యాక్టివేషన్ కోసం వేచి ఉంది. పైన ఉన్న Google Play కార్డ్ ద్వారా ఇప్పుడే అప్‌గ్రేడ్ చేయవచ్చు లేదా మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'
                    : 'ఈ లిస్టింగ్ ప్రస్తుతం యాక్టివేషన్ కోసం వేచి ఉంది. మీ ఖాతాలో యాక్టివేట్ అయిన వెంటనే ఇక్కడ ఆటోమేటిక్‌గా సింక్ అవుతుంది.')}
            </Text>
          </View>
        )}

        {/* ─── LEAD ANALYTICS CARDS ─────────────────────────────────────── */}
        <Text style={styles.sectionHeader}>Inquiries &amp; Engagement</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Ionicons name="eye" size={22} color="#2563EB" />
            <Text style={styles.kpiValue}>{business.viewCount || 0}</Text>
            <Text style={styles.kpiLabel}>Profile Views</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="call" size={22} color="#10B981" />
            <Text style={styles.kpiValue}>{business.callCount || 0}</Text>
            <Text style={styles.kpiLabel}>Phone Calls</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="logo-whatsapp" size={22} color="#16A34A" />
            <Text style={styles.kpiValue}>{business.whatsappCount || 0}</Text>
            <Text style={styles.kpiLabel}>WhatsApp Taps</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="star" size={22} color="#F59E0B" />
            <Text style={styles.kpiValue}>
              {business.ratingCount && business.ratingCount > 0 ? `${Number(business.ratingAvg || 5.0).toFixed(1)} ★` : '—'}
            </Text>
            <Text style={styles.kpiLabel}>Rating Score</Text>
          </View>
        </View>

        {/* Festival Offer CTA */}
        <TouchableOpacity
          onPress={() => {
            if (!planMeta.isPaidActive) {
              Alert.alert(
                language === 'en' ? 'Standard & Featured Account Feature' : 'ప్రచార ఫీచర్',
                language === 'en'
                  ? (PLAY_BILLING_ENABLED
                      ? 'Publishing Hot Deals and Festival Offers is included with Standard and Featured accounts. Upgrade anytime using the Google Play upgrade card above.'
                      : 'Publishing Hot Deals and Festival Offers is included with Standard and Featured merchant accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
                  : (PLAY_BILLING_ENABLED
                      ? 'హాట్ డీల్స్ మరియు ఆఫర్లు స్టాండర్డ్ మరియు ఫీచర్డ్ ఖాతాలకు అందుబాటులో ఉంటాయి. పైన ఉన్న Google Play కార్డ్ ద్వారా అప్‌గ్రేడ్ చేయండి.'
                      : 'హాట్ డీల్స్ మరియు ఆఫర్లు స్టాండర్డ్ మరియు ఫీచర్డ్ ఖాతాలకు అందుబాటులో ఉంటాయి. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
                [{ text: language === 'en' ? 'OK' : 'సరే', style: 'cancel' }]
              );
              return;
            }
            if (!planMeta.isFeatured && myOffers.length >= 3) {
              Alert.alert(
                'Offer Limit Reached',
                'Standard plan allows up to 3 active offers. Delete an old offer below to post a new one.'
              );
              return;
            }
            setOfferModalVisible(true);
          }}
          style={styles.offerCtaCard}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.offerCtaTitle}>🎁 Post an Offer</Text>
              {!planMeta.isPaidActive && (
                <View style={{ backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>STANDARD+</Text>
                </View>
              )}
            </View>
            <Text style={styles.offerCtaSub}>Publish special offers, discounts and seasonal promotions for Kurnool residents.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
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
                  Alert.alert('Paid Tier Required', 'Publishing Hot Deals is included with active Standard or Featured business tiers.');
                  return;
                }
                if (!planMeta.isFeatured && myOffers.length >= 3) {
                  Alert.alert('Offer Limit Reached', 'Standard tier allows up to 3 active offers. Remove an existing offer to post a new one.');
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
                      Alert.alert('Paid Tier Required', 'Publishing Hot Deals is included with active Standard or Featured business tiers.');
                      return;
                    }
                    if (!planMeta.isFeatured && myOffers.length >= 3) {
                      Alert.alert('Offer Limit Reached', 'Standard tier allows up to 3 active offers. Remove an existing offer to post a new one.');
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
                  <View key={off.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B' }} numberOfLines={1}>{off.title_en}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#D97706', marginTop: 2 }}>{off.discountText} {off.validUntil ? `• ${off.validUntil}` : ''}</Text>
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
                      style={{ padding: 8, borderRadius: 10, backgroundColor: '#FEE2E2' }}
                    >
                      <Ionicons name="trash-outline" size={16} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* ─── POST PRODUCT TO LOCAL MARKET CTA ─── */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            if (!planMeta.isPaidActive) {
              Alert.alert(
                language === 'en' ? 'Standard & Featured Account Feature' : 'స్టోర్ ప్రొడక్ట్ ఫీచర్',
                language === 'en'
                  ? (PLAY_BILLING_ENABLED
                      ? 'Posting items in Local Market is included with Standard (up to 15 items) and Featured (up to 50 items) accounts. Upgrade anytime using the Google Play upgrade card above.'
                      : 'Posting items in Local Market is included with Standard (up to 15 items) and Featured (up to 50 items) accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.')
                  : (PLAY_BILLING_ENABLED
                      ? 'లోకల్ మార్కెట్‌లో స్టోర్ ఉత్పత్తుల పోస్టింగ్ స్టాండర్డ్ మరియు ఫీచర్డ్ ఖాతాలకు అందుబాటులో ఉంటుంది. పైన ఉన్న Google Play కార్డ్ ద్వారా అప్‌గ్రేడ్ చేయండి.'
                      : 'లోకల్ మార్కెట్‌లో స్టోర్ ఉత్పత్తుల పోస్టింగ్ స్టాండర్డ్ మరియు ఫీచర్డ్ ఖాతాలకు అందుబాటులో ఉంటుంది. ఈ యాప్‌లో ప్లాన్‌లు కొనుగోలు చేయలేరు — మీ ఖాతాలోని యాక్టివ్ ప్లాన్ ఆటోమేటిక్‌గా సింక్ అవుతుంది.'),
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
          style={[styles.offerCtaCard, { backgroundColor: '#059669', marginTop: 10 }]}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.offerCtaTitle}>📦 Post a Product</Text>
              {!planMeta.isPaidActive && (
                <View style={{ backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>STANDARD+</Text>
                </View>
              )}
            </View>
            <Text style={styles.offerCtaSub}>
              {planMeta.isPaidActive
                ? `List up to ${planMeta.maxProducts} items in Local Market (${myBazaarItems.length} listed).`
                : 'Post items in Local Market.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        {/* ─── COMPACT MY PRODUCTS SUMMARY CARD (OPENS DEDICATED MANAGER MODAL) ─── */}
        {(() => {
          const maxProducts = planMeta.isPaidActive ? planMeta.maxProducts : 0;
          const activeCount = myBazaarItems.filter(i => i.status !== 'sold').length;
          return (
            <View style={{ marginTop: 14, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>
                  🛍️ Store Products ({planMeta.isPaidActive ? `${myBazaarItems.length} / ${maxProducts}` : myBazaarItems.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                  {planMeta.isPaidActive
                    ? `${activeCount} Active • Tap Manage All to mark sold or delete`
                    : 'Included with active Standard (15) or Featured (50) tiers'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (!planMeta.isPaidActive) {
                      Alert.alert('Paid Tier Required', 'Local Market product listings are included with active Standard (15 items) or Featured (50 items) tiers.');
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

        {/* ─── CUSTOMER LEADS SECTION (STANDARD & PREMIUM FEATURED ONLY) ─────────────── */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.sectionHeader}>
              {language === 'en' ? 'Inquiries' : 'విచారణలు'} ({leads.length})
            </Text>
            {!planMeta.isPaidActive && (
              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#B45309' }}>STANDARD / FEATURED</Text>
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
                <Ionicons name="refresh" size={14} color="#2563EB" />
                <Text style={{ fontSize: 12, color: '#2563EB', fontWeight: '700' }}>Refresh</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {!planMeta.isPaidActive ? (
          <View style={[styles.emptyLeadsBox, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
            <Ionicons name="lock-closed" size={26} color="#D97706" />
            <Text style={[styles.emptyLeadsTitle, { color: '#92400E' }]}>
              {leads.length > 0
                ? `${leads.length} Inquiry${leads.length > 1 ? ' Logs' : ' Log'} Recorded`
                : 'Call & WhatsApp Inquiry Log'}
            </Text>
            <Text style={[styles.emptyLeadsSub, { color: '#78350F' }]}>
              {PLAY_BILLING_ENABLED
                ? 'Live customer inquiry details are included with Standard & Featured business accounts. Upgrade anytime using the Google Play card above.'
                : 'Live customer inquiry details are included with Standard & Featured business accounts. Listing tiers cannot be purchased inside this app — any active tier on your account syncs here automatically.'}
            </Text>
          </View>
        ) : leads.length === 0 ? (
          <View style={styles.emptyLeadsBox}>
            <Ionicons name="notifications-outline" size={26} color="#94A3B8" />
            <Text style={styles.emptyLeadsTitle}>No Leads Yet</Text>
            <Text style={styles.emptyLeadsSub}>
              When citizens in Kurnool view your storefront or initiate a call/WhatsApp inquiry, their lead details will appear here instantly.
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
                      color={item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#2563EB'}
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
                          { color: item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#2563EB' }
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
                        style={styles.leadCallBtn}
                      >
                        <Ionicons name="call" size={13} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          const cleanLead = String(item.citizenPhone || '').replace(/\D/g, '').slice(-10);
                          if (!cleanLead) return;
                          const msg = encodeURIComponent(`Hello, thank you for checking out ${business.name_en} on Kurnool One! How can we assist you?`);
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
                  backgroundColor: '#EFF6FF',
                  paddingVertical: 10,
                  borderRadius: 10,
                  gap: 6,
                  borderWidth: 1,
                  borderColor: '#BFDBFE',
                  marginTop: 4,
                  opacity: loadingMoreLeads ? 0.6 : 1,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#2563EB' }}>
                  {loadingMoreLeads
                    ? (language === 'en' ? 'Loading more...' : 'లోడ్ అవుతోంది...')
                    : (language === 'en' ? 'Load More Leads →' : 'మరిన్ని లీడ్స్ లోడ్ చేయండి →')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ─── DEDICATED PRODUCTS MANAGER MODAL ─── */}
        <Modal
          visible={showProductsManagerModal}
          animationType="slide"
          onRequestClose={() => setShowProductsManagerModal(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>
                  🛍️ Manage Store Products ({myBazaarItems.length})
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                  Mark items sold or delete to free up product slots
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (!planMeta.isPaidActive) {
                      Alert.alert('Paid Tier Required', 'Local Market product listings are included with active Standard (15 items) or Featured (50 items) tiers.');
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
                <View key={item.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', flexShrink: 1 }} numberOfLines={1}>
                        {item.title_en}
                      </Text>
                      {item.status === 'sold' && (
                        <View style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                          <Text style={{ fontSize: 9, fontWeight: '800', color: '#DC2626' }}>SOLD</Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#059669', marginTop: 2 }}>
                      {String(item.price || '').startsWith('₹') ? item.price : `₹${item.price}`}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => handleMarkSoldBazaar(item)}
                      style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: item.status === 'sold' ? '#ECFDF5' : '#F1F5F9' }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: item.status === 'sold' ? '#059669' : '#475569' }}>
                        {item.status === 'sold' ? 'Activate' : 'Mark Sold'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteBazaarItem(item.id)}
                      style={{ padding: 8, borderRadius: 8, backgroundColor: '#FEE2E2' }}
                    >
                      <Ionicons name="trash-outline" size={16} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* ─── EDIT PROFILE FORM ────────────────────────────────────────── */}
        <Text style={[styles.sectionHeader, { marginTop: 24 }]}>Edit Listing Information</Text>

        {/* Visual Branding Section: Logo & Cover Image */}
        <View style={styles.brandingBox}>
          <Text style={styles.brandingBoxTitle}>Business Logo & Storefront Cover</Text>
          <Text style={styles.brandingBoxSub}>Tap below to update your official logo or cover banner</Text>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            {/* Logo Column */}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity
                onPress={pickAndUploadLogo}
                disabled={uploadingLogo}
                style={styles.logoPickerBtn}
              >
                {logoUrl ? (
                  <Image source={{ uri: logoUrl }} style={styles.logoPreviewImg} />
                ) : (
                  <View style={styles.logoPlaceholder}>
                    <Ionicons name="camera-outline" size={26} color="#2563EB" />
                    <Text style={styles.pickerHintText}>Add Logo</Text>
                  </View>
                )}
                {uploadingLogo && (
                  <View style={styles.pickerOverlayLoading}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
              <Text style={styles.pickerLabel}>1:1 Business Logo</Text>
            </View>

            {/* Cover Column */}
            <View style={{ flex: 1.6, alignItems: 'center' }}>
              <TouchableOpacity
                onPress={pickAndUploadCover}
                disabled={uploadingCover}
                style={styles.coverPickerBtn}
              >
                {coverImageUrl ? (
                  <Image source={{ uri: coverImageUrl }} style={styles.coverPreviewImg} />
                ) : (
                  <View style={styles.coverPlaceholder}>
                    <Ionicons name="image-outline" size={26} color="#2563EB" />
                    <Text style={styles.pickerHintText}>Add Cover Image</Text>
                  </View>
                )}
                {uploadingCover && (
                  <View style={styles.pickerOverlayLoading}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
              <Text style={styles.pickerLabel}>16:9 Cover Banner</Text>
            </View>
          </View>

          {/* Business Gallery Photos (Up to 10 for Paid) */}
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E293B', flex: 1 }}>
                {language === 'en' ? 'Storefront & Product Gallery Photos' : 'వ్యాపార గ్యాలరీ ఫోటోలు'} ({galleryPhotos.length}/10)
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {!planMeta.isPaidActive && (
                  <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#B45309' }}>1 Free Photo</Text>
                  </View>
                )}
                <TouchableOpacity
                  onPress={() => setShowGalleryManagerModal(true)}
                  style={{ backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>Manage All →</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Modal visible={showGalleryManagerModal} animationType="slide" onRequestClose={() => setShowGalleryManagerModal(false)}>
              <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>Storefront Gallery ({galleryPhotos.length}/10)</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>Add or remove storefront &amp; product photos</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {galleryPhotos.length < 10 && (
                      <TouchableOpacity onPress={pickAndUploadGalleryPhoto} disabled={uploadingGallery} style={{ backgroundColor: '#2563EB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+ Add</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => setShowGalleryManagerModal(false)} style={{ padding: 6 }}>
                      <Ionicons name="close" size={24} color="#0F172A" />
                    </TouchableOpacity>
                  </View>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {galleryPhotos.length === 0 ? (
                    <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', width: '100%', paddingVertical: 40 }}>No gallery photos uploaded yet. Tap + Add above.</Text>
                  ) : (
                    galleryPhotos.map((imgUri, idx) => (
                      <View key={idx} style={{ width: '47%', aspectRatio: 1.2, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#CBD5E1', position: 'relative' }}>
                        <Image source={{ uri: imgUri }} style={{ width: '100%', height: '100%' }} />
                        <TouchableOpacity onPress={() => handleRemoveGalleryPhoto(idx)} style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(220,38,38,0.9)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </ScrollView>
              </SafeAreaView>
            </Modal>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {galleryPhotos.map((imgUri, idx) => (
                <View key={idx} style={{ position: 'relative', width: 70, height: 70, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#CBD5E1' }}>
                  <Image source={{ uri: imgUri }} style={{ width: '100%', height: '100%' }} />
                  <TouchableOpacity
                    onPress={() => handleRemoveGalleryPhoto(idx)}
                    style={{ position: 'absolute', top: 3, right: 3, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 10, padding: 2 }}
                  >
                    <Ionicons name="close" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}

              {galleryPhotos.length < 10 && (
                <TouchableOpacity
                  onPress={pickAndUploadGalleryPhoto}
                  disabled={uploadingGallery}
                  style={{
                    width: 70,
                    height: 70,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: '#93C5FD',
                    backgroundColor: '#EFF6FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {uploadingGallery ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : (
                    <>
                      <Ionicons name="add-circle" size={24} color="#2563EB" />
                      <Text style={{ fontSize: 9, fontWeight: '700', color: '#1D4ED8', marginTop: 2 }}>+ Add Photo</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <Text style={styles.label}>Customer Call Phone Number *</Text>
        <TextInput
          style={styles.input}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.label}>WhatsApp Chat Number *</Text>
        <TextInput
          style={styles.input}
          keyboardType="phone-pad"
          value={whatsapp}
          onChangeText={setWhatsapp}
        />

        <BusinessHoursSelector
          value={operatingHours}
          onChange={(newSchedule, summary) => {
            setOperatingHours(newSchedule);
            setTiming(summary);
          }}
          title={language === 'en' ? 'Operating / Working Hours' : 'పనివేళలు'}
        />

        <Text style={styles.label}>Amenities & Features</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {[
            { id: 'AC', label: '❄️ AC' },
            { id: 'Wi-Fi', label: '📶 Free Wi-Fi' },
            { id: 'UPI', label: '📱 UPI / QR Accepted' },
            { id: 'Cards', label: '💳 Cards Accepted' },
            { id: 'Parking', label: '🚗 Parking' },
            { id: 'Home Delivery', label: '🛵 Home Delivery' },
            { id: 'Wheelchair Accessible', label: '♿ Wheelchair Accessible' },
          ].map(amenity => {
            const isSelected = selectedAmenities.includes(amenity.id);
            return (
              <TouchableOpacity
                key={amenity.id}
                onPress={() => toggleAmenity(amenity.id)}
                style={{
                  backgroundColor: isSelected ? '#ECFDF5' : '#F8FAFC',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: isSelected ? '#059669' : '#CBD5E1',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: isSelected ? '#065F46' : '#64748B' }}>
                  {amenity.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Full Address in Kurnool *</Text>
        <TextInput
          style={styles.input}
          value={address}
          onChangeText={setAddress}
        />

        <Text style={styles.label}>Landmark</Text>
        <TextInput
          style={styles.input}
          value={landmark}
          onChangeText={setLandmark}
        />

        <Text style={styles.label}>Official Website (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://..."
          autoCapitalize="none"
          keyboardType="url"
          value={website}
          onChangeText={setWebsite}
        />

        <Text style={styles.label}>Google Maps Location Share Link</Text>
        <TextInput
          style={styles.input}
          placeholder="https://maps.app.goo.gl/..."
          autoCapitalize="none"
          keyboardType="url"
          value={googleMapsUrl}
          onChangeText={setGoogleMapsUrl}
        />

        <Text style={[styles.sectionHeader, { marginTop: 20 }]}>Social Media & Online Links (All Optional)</Text>

        <Text style={styles.label}>Instagram Handle / URL (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://instagram.com/your_shop"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={instagram}
          onChangeText={setInstagram}
        />

        <Text style={styles.label}>Facebook Page URL (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://facebook.com/your_shop"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={facebook}
          onChangeText={setFacebook}
        />

        <Text style={styles.label}>YouTube Channel URL (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://youtube.com/@your_channel"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={youtube}
          onChangeText={setYoutube}
        />

        <Text style={styles.label}>LinkedIn Page URL (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://linkedin.com/company/your_business"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={linkedin}
          onChangeText={setLinkedin}
        />

        <Text style={styles.label}>Business Description</Text>
        <TextInput
          style={[styles.input, { minHeight: 90 }]}
          multiline
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity
          onPress={handleSaveProfile}
          disabled={saving}
          style={styles.saveBtn}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Updates</Text>
          )}
        </TouchableOpacity>

        {/* ─── DANGER ZONE: DELETE BUSINESS ─── */}
        <View style={{ marginTop: 32, padding: 16, backgroundColor: '#FEF2F2', borderRadius: 16, borderWidth: 1, borderColor: '#FEE2E2' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#DC2626', marginBottom: 4 }}>
            {language === 'en' ? 'Delete Business Listing' : 'వ్యాపార జాబితాను తొలగించండి'}
          </Text>
          <Text style={{ fontSize: 12, color: '#991B1B', lineHeight: 18, marginBottom: 14 }}>
            {language === 'en'
              ? 'Permanently delete your business listing and storefront from Kurnool One. This action cannot be undone.'
              : 'కర్నూలు వన్ నుండి మీ వ్యాపార వివరాలను శాశ్వతంగా తొలగిస్తుంది. ఈ చర్యను రద్దు చేయలేరు.'}
          </Text>
          <TouchableOpacity
            onPress={handleDeleteBusinessListing}
            style={{ backgroundColor: '#DC2626', paddingVertical: 12, borderRadius: 10, alignItems: 'center' }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
              {language === 'en' ? '🗑️ Permanently Delete My Business' : '🗑️ నా వ్యాపారాన్ని తొలగించు'}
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
              <Text style={styles.modalTitle}>Post an Offer</Text>
              <TouchableOpacity onPress={() => setOfferModalVisible(false)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Offer Headline *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Festival Special 25% Off on Dinner"
              maxLength={100}
              value={offerTitle}
              onChangeText={setOfferTitle}
            />

            <Text style={styles.label}>Discount Tag *</Text>
            <TextInput
              style={[styles.input, { marginBottom: 8 }]}
              placeholder="e.g. FLAT 25% OFF"
              maxLength={40}
              value={discountTag}
              onChangeText={setDiscountTag}
            />

            {/* Quick Discount Suggestions (wrapping chips immediately under Discount Tag) */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {[
                'FLAT 10% OFF',
                'FLAT 20% OFF',
                'FLAT 50% OFF',
                'BUY 1 GET 1 FREE',
                'UP TO 40% OFF',
                'FREE CONSULTATION',
                'FREE INSPECTION',
                'FESTIVAL SPECIAL DEAL',
                '₹100 OFF ON ₹500+',
              ].map((chip) => (
                <TouchableOpacity
                  key={chip}
                  onPress={() => setDiscountTag(chip)}
                  style={{
                    backgroundColor: discountTag === chip ? '#2563EB' : '#EFF6FF',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: discountTag === chip ? '#2563EB' : '#BFDBFE',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: discountTag === chip ? '#FFFFFF' : '#1D4ED8' }}>
                    {chip}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Offer Price (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. ₹499 (leave blank if not applicable)"
              maxLength={30}
              value={offerPrice}
              onChangeText={setOfferPrice}
            />

            <Text style={styles.label}>Offer Expiry Date *</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {[7, 15, 30].map((days) => {
                const applyPreset = () => {
                  const d = new Date();
                  d.setDate(d.getDate() + days);
                  d.setHours(23, 59, 59, 999);
                  setValidUntilDate(d);
                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                  setValidUntil(`Valid till ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`);
                };
                return (
                  <TouchableOpacity
                    key={days}
                    onPress={applyPreset}
                    style={{
                      flex: 1,
                      paddingVertical: 7,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: '#BFDBFE',
                      backgroundColor: '#F8FAFC',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#1D4ED8' }}>{days} Days</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowDatePicker(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: validUntil ? '#2563EB' : '#BFDBFE',
                backgroundColor: '#EFF6FF',
                marginBottom: 14,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="calendar" size={18} color="#2563EB" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: validUntil ? '#1D4ED8' : '#64748B' }}>
                  {validUntil || 'Select Expiry Date...'}
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#2563EB' }}>Pick Date ▼</Text>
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
                  <Ionicons name="camera-outline" size={24} color="#2563EB" />
                  <Text style={styles.addOfferPhotoText}>
                    {offerImages.length === 0 ? '+ Add Photo' : '+ 2nd Photo'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={handlePublishOffer}
              disabled={publishingOffer}
              style={[styles.saveBtn, { backgroundColor: '#F59E0B', marginTop: 6 }]}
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
        }}
      />

      {/* ─── MULTI-STORE PICKER MODAL ────────────────────────────────────── */}
      <Modal visible={showShopPicker} transparent statusBarTranslucent animationType="fade" onRequestClose={() => setShowShopPicker(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>
                {language === 'en' ? 'Select Store to Manage' : 'నిర్వహించాల్సిన దుకాణాన్ని ఎంచుకోండి'}
              </Text>
              <TouchableOpacity onPress={() => setShowShopPicker(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {allBusinesses.map((b) => {
                const isCurrent = b.id === business?.id;
                const bMeta = getBusinessPlanMeta(b);
                return (
                  <TouchableOpacity
                    key={b.id}
                    onPress={() => {
                      setShowShopPicker(false);
                      populateBusinessFields(b);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderRadius: 14,
                      backgroundColor: isCurrent ? '#EFF6FF' : '#F8FAFC',
                      borderWidth: 1,
                      borderColor: isCurrent ? '#3B82F6' : '#E2E8F0',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isCurrent ? '#1D4ED8' : '#0F172A' }}>
                          {b.name_en}
                        </Text>
                        <View style={{ backgroundColor: bMeta.badgeBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: bMeta.badgeColor }}>
                            {bMeta.shortBadge}
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                        {b.address || 'Kurnool'}
                      </Text>
                    </View>
                    {isCurrent && <Ionicons name="checkmark-circle" size={20} color="#2563EB" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── POST PRODUCT TO LOCAL MARKET MODAL ───────────────────────── */}
      <Modal visible={bazaarModalVisible} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setBazaarModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { maxHeight: '88%', paddingBottom: 28 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <View>
                <Text style={styles.modalTitle}>📦 List Store Product</Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>Showcase in Local Market with verified store badge</Text>
              </View>
              <TouchableOpacity onPress={() => setBazaarModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Product Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 32-inch Smart LED TV (Brand New)"
                value={bazaarTitle}
                onChangeText={setBazaarTitle}
              />

              <Text style={styles.label}>Selling Price (₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. ₹14,999"
                value={bazaarPrice}
                onChangeText={setBazaarPrice}
              />

              <Text style={styles.label}>Category</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Electronics, Clothing, Home, etc."
                value={bazaarCategory}
                onChangeText={setBazaarCategory}
              />

              <Text style={styles.label}>Description / Warranty Details</Text>
              <TextInput
                style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
                placeholder="Brand new showroom unit, 1 year warranty, invoice available..."
                multiline
                value={bazaarDescription}
                onChangeText={setBazaarDescription}
              />

              <Text style={styles.label}>Product Photos (Up to 3)</Text>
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
                    <Ionicons name="camera-outline" size={24} color="#059669" />
                    <Text style={[styles.addOfferPhotoText, { color: '#059669' }]}>+ Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={handlePublishBazaarItem}
                disabled={publishingBazaar}
                style={[styles.saveBtn, { backgroundColor: '#059669', marginTop: 8 }]}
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

      {/* ─── ALL LEADS MODAL ─────────────────────────────────────── */}
      <Modal visible={showAllLeadsModal} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setShowAllLeadsModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { maxHeight: '80%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <View>
                <Text style={styles.modalTitle}>
                  {language === 'en' ? 'All Customer Leads' : 'అన్ని కస్టమర్ లీడ్స్'} ({leads.length})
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
                          color={item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#2563EB'}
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
                              { color: item.actionType === 'call' ? '#059669' : item.actionType === 'whatsapp' ? '#16A34A' : '#2563EB' }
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
                            style={styles.leadCallBtn}
                          >
                            <Ionicons name="call" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              const cleanLead = String(item.citizenPhone || '').replace(/\D/g, '').slice(-10);
                              if (!cleanLead) return;
                              const msg = encodeURIComponent(`Hello, thank you for checking out ${business?.name_en || 'our business'} on Kurnool One! How can we assist you?`);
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
                      backgroundColor: '#EFF6FF',
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#BFDBFE',
                      marginTop: 8,
                      opacity: loadingMoreLeads ? 0.6 : 1,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#1D4ED8' }}>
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
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  centerContainer: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' },
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  navTitle: { fontSize: 17, fontWeight: '800', color: '#111827' },
  heroCard: {
    backgroundColor: '#1E3A8A', borderRadius: 20, padding: 18, marginBottom: 20,
    shadowColor: '#1E3A8A', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 5,
  },
  tierPill: { backgroundColor: '#3B82F6', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  tierPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  heroTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginTop: 6 },
  heroSub: { fontSize: 12, color: '#BFDBFE', marginTop: 2 },
  sectionHeader: { fontSize: 15, fontWeight: '900', color: '#111827', marginBottom: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  kpiCard: {
    width: '48%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center',
  },
  kpiValue: { fontSize: 22, fontWeight: '900', color: '#111827', marginTop: 6 },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', marginTop: 2 },
  offerCtaCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#D97706', padding: 16, borderRadius: 18, marginTop: 4,
  },
  offerCtaTitle: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  offerCtaSub: { fontSize: 11, color: '#FEF3C7', marginTop: 2 },
  label: { fontSize: 11, fontWeight: '700', color: '#374151', textTransform: 'uppercase', marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: '#111827', marginBottom: 14,
  },
  saveBtn: {
    backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 14,
    alignItems: 'center', marginTop: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  brandingBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  brandingBoxTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  brandingBoxSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  logoPickerBtn: {
    width: '100%',
    height: 100,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoPreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  logoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 4,
  },
  pickerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 6,
  },
  coverPickerBtn: {
    width: '100%',
    height: 100,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverPreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  coverPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerOverlayLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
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
    color: '#059669',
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
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addOfferPhotoText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  planStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  planStatusTitle: { fontSize: 13, fontWeight: '800', color: '#1E40AF' },
  planStatusDesc: { fontSize: 11, color: '#3B82F6', marginTop: 3, lineHeight: 15 },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  upgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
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
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  upgradePlanName: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  upgradePriceBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  upgradePriceText: { fontSize: 12, fontWeight: '900', color: '#2563EB' },
  upgradePerk: { fontSize: 11, color: '#475569' },
  proceedUpgradeBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  proceedUpgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
