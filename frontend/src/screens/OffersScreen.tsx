import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  Image, Linking, ActivityIndicator, StatusBar, StyleSheet, Modal, Share,
  TextInput, Alert, RefreshControl, ScrollView, Dimensions, BackHandler,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../config/firebase';
import { useLanguage } from '../context/LanguageContext';
import { pickImageWithFreeStyleCrop } from '../utils/imageUploadHelper';
import { playRewardedAdForPhotoUnlock, preloadRewardedPhotoAd, showInterstitialAd } from '../services/adService';
import { SafeBannerAd } from '../components/SafeBannerAd';
import { SafeNativeAd } from '../components/SafeNativeAd';
import { ReportModal } from '../components/ReportModal';
import { getAdUnitId } from '../config/ads';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const BANNER_AD_UNIT = getAdUnitId('BANNER_OFFERS');
import {
  fetchOffers,
  fetchMarketplaceItems,
  createMarketplaceItem,
  updateMarketplaceItem,
  deleteMarketplaceItem,
  uploadOfferImage,
  trackItemView,
  OfferItem,
  MarketplaceItem,
} from '../services/directoryService';

export const DEAL_FILTER_CATEGORIES = [
  { id: 'all', label_en: 'All Deals', label_te: 'అన్ని ఆఫర్లు', icon: 'flame' },
  { id: 'restaurants_dining', label_en: 'Restaurants', label_te: 'రెస్టారెంట్లు', icon: 'restaurant' },
  { id: 'cafes_bakeries', label_en: 'Cafes & Sweets', label_te: 'కేఫ్‌లు & స్వీట్స్', icon: 'cafe' },
  { id: 'clothing_fashion', label_en: 'Fashion', label_te: 'ఫ్యాషన్ & బట్టలు', icon: 'shirt' },
  { id: 'electronics_mobiles', label_en: 'Electronics', label_te: 'ఎలక్ట్రానిక్స్', icon: 'phone-portrait' },
  { id: 'supermarkets_groceries', label_en: 'Groceries', label_te: 'కిరాణా & మార్కెట్', icon: 'cart' },
  { id: 'beauty_salons', label_en: 'Beauty & Salon', label_te: 'బ్యూటీ & సెలూన్', icon: 'sparkles' },
];

export const MARKET_FILTER_CATEGORIES = [
  { id: 'all', label_en: 'All Items', label_te: 'అన్నీ' },
  { id: 'Two-Wheelers', label_en: '🏍️ Two-Wheelers', label_te: '🏍️ బైక్స్ & స్కూటర్లు' },
  { id: 'Mobiles & Tablets', label_en: '📱 Mobiles', label_te: '📱 మొబైల్స్' },
  { id: 'Electronics', label_en: '💻 Electronics', label_te: '💻 ఎలక్ట్రానిక్స్' },
  { id: 'Home Appliances', label_en: '📺 Appliances', label_te: '📺 గృహోపకరణాలు' },
  { id: 'Properties & Plots', label_en: '🏠 Properties', label_te: '🏠 ఇళ్ళు & ప్లాట్లు' },
  { id: 'Furniture', label_en: '🛋️ Furniture', label_te: '🛋️ ఫర్నిచర్' },
  { id: 'Others', label_en: '🛠️ Tools & Others', label_te: '🛠️ టూల్స్ & ఇతరాలు' },
];

export interface MarketItem {
  id: string;
  title_en: string;
  title_te?: string;
  price: string;
  category: string;
  sellerName: string;
  sellerPhone: string;
  sellerWhatsapp?: string;
  sellerUid?: string;
  area: string;
  condition: string;
  postedDate?: string;
  imageUrl?: string;
  images?: string[];
  description: string;
  status?: string;
  sourceType?: 'user' | 'business' | 'professional';
  businessName?: string;
  professionalName?: string;
  viewCount?: number;
}

export default function OffersScreen({ route, navigation }: any) {
  const { language } = useLanguage();
  const initialTab = route?.params?.initialTab;
  const [activeTab, setActiveTab] = useState<'offers' | 'marketplace'>(
    initialTab === 'marketplace' ? 'marketplace' : 'offers'
  );

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [marketItems, setMarketItems] = useState<MarketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportingTarget, setReportingTarget] = useState<{ id: string; title: string; type: 'deal' | 'marketplace' } | null>(null);

  // Filter States
  const [dealSearchQuery, setDealSearchQuery] = useState('');
  const [marketSearchQuery, setMarketSearchQuery] = useState('');
  const [selectedMarketCategory, setSelectedMarketCategory] = useState('all');
  const [sellerTypeFilter, setSellerTypeFilter] = useState<'all' | 'business' | 'professional' | 'user'>('all');

  const handleToggleSold = async (item: MarketItem) => {
    const isCurrentlySold = item.status === 'sold';
    const newStatus: 'active' | 'sold' = isCurrentlySold ? 'active' : 'sold';
    try {
      await updateMarketplaceItem(item.id, { status: newStatus });
      setMarketItems(prev => prev.map(i => i.id === item.id ? { ...i, status: newStatus } : i));
      Alert.alert(
        newStatus === 'sold'
          ? (language === 'en' ? 'Item Marked as SOLD' : 'వస్తువు అమ్ముడైంది')
          : (language === 'en' ? 'Item Marked as AVAILABLE' : 'వస్తువు అందుబాటులోకి వచ్చింది'),
        newStatus === 'sold'
          ? (language === 'en' ? 'Buyers will now see this item marked as 🔴 SOLD OUT.' : 'కొనుగోలుదారులకు ఇది 🔴 SOLD OUT గా కనిపిస్తుంది.')
          : (language === 'en' ? 'This item is now active and available for buyers.' : 'ఈ వస్తువు తిరిగి కొనుగోలుదారులకు అందుబాటులో ఉంది.')
      );
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not update status');
    }
  };

  const displayedOffers = !dealSearchQuery.trim()
    ? offers
    : offers.filter(o => {
      const q = dealSearchQuery.toLowerCase();
      return (
        (o.title_en || '').toLowerCase().includes(q) ||
        (o.businessName || '').toLowerCase().includes(q) ||
        (o.discountText || '').toLowerCase().includes(q) ||
        (o.category || '').toLowerCase().includes(q) ||
        (o.description_en || '').toLowerCase().includes(q)
      );
    });

  const displayedMarketItems = marketItems.filter(m => {
    const itemCat = (m.category || '').toLowerCase();
    const selCat = selectedMarketCategory.toLowerCase();
    const knownMainCats = ['two-wheelers', 'mobiles & tablets', 'electronics', 'home appliances', 'properties & plots', 'furniture'];
    const matchesCategory =
      selectedMarketCategory === 'all' ||
      itemCat === selCat ||
      (selectedMarketCategory === 'Furniture' && itemCat.includes('furniture')) ||
      (selectedMarketCategory === 'Electronics' && (itemCat.includes('electronic') || itemCat.includes('gadget'))) ||
      (selectedMarketCategory === 'Others' && !knownMainCats.some(k => itemCat === k || itemCat.includes(k.split(' ')[0])));
    const matchesSeller = sellerTypeFilter === 'all' ||
      (sellerTypeFilter === 'business' && (m.sourceType === 'business' || !!m.businessName)) ||
      (sellerTypeFilter === 'professional' && (m.sourceType === 'professional' || !!m.professionalName)) ||
      (sellerTypeFilter === 'user' && (!m.sourceType || m.sourceType === 'user') && !m.businessName && !m.professionalName);
    const mq = marketSearchQuery.trim().toLowerCase();
    const matchesSearch = !mq ||
      (m.title_en || '').toLowerCase().includes(mq) ||
      (m.description || '').toLowerCase().includes(mq) ||
      (m.area || '').toLowerCase().includes(mq) ||
      (m.category || '').toLowerCase().includes(mq);
    return matchesCategory && matchesSeller && matchesSearch;
  });

  // Marketplace Post State
  const [postModalVisible, setPostModalVisible] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const selectedDeal = selectedDealId ? (offers.find(d => d.id === selectedDealId) || null) : null;
  const [selectedMarketItem, setSelectedMarketItem] = useState<MarketItem | null>(null);
  const [disclaimerExpanded, setDisclaimerExpanded] = useState(false);
  const viewedItemsSession = useRef<Set<string>>(new Set());

  const formatViewCount = (count?: number) => {
    if (!count || count <= 0) return '0';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return String(count);
  };

  const closeDealModal = () => {
    setViewerVisible(false);
    setViewerImages([]);
    setViewerIndex(0);
    setSelectedDealId(null);
  };

  const closeMarketModal = () => {
    setViewerVisible(false);
    setViewerImages([]);
    setViewerIndex(0);
    setSelectedMarketItem(null);
  };

  const handleOpenMarketItem = (item: MarketItem) => {
    setViewerVisible(false);
    setViewerImages([]);
    setViewerIndex(0);
    if (item.id) {
      trackItemView('marketplace', item.id);
      const updatedCount = (item.viewCount || 0) + 1;
      setMarketItems(prev => prev.map(m => m.id === item.id ? { ...m, viewCount: updatedCount } : m));
      setSelectedMarketItem({ ...item, viewCount: updatedCount });
    } else {
      setSelectedMarketItem(item);
    }
    setMarketPhotoIdx(0);
    showInterstitialAd(() => { });
  };

  const handleOpenDeal = (deal: OfferItem) => {
    setViewerVisible(false);
    setViewerImages([]);
    setViewerIndex(0);
    setDealPhotoIdx(0);
    if (deal.id) {
      trackItemView('promotions', deal.id);
      const updatedCount = (deal.viewCount || 0) + 1;
      setOffers(prev => prev.map(d => d.id === deal.id ? { ...d, viewCount: updatedCount } : d));
      setSelectedDealId(deal.id);
    }
  };
  const [dealPhotoIdx, setDealPhotoIdx] = useState(0);
  const [marketPhotoIdx, setMarketPhotoIdx] = useState(0);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState('Two-Wheelers');
  const [postPrice, setPostPrice] = useState('');
  const [postCondition, setPostCondition] = useState('');
  const [postArea, setPostArea] = useState('');
  const [postPhone, setPostPhone] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);

  // Image Viewer State
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  const openImageViewer = (imgs: string[], initialIdx = 0) => {
    if (imgs && imgs.length > 0) {
      setViewerImages(imgs);
      setViewerIndex(initialIdx);
      setViewerVisible(true);
    }
  };

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const viewerVisibleRef = useRef(viewerVisible);
  viewerVisibleRef.current = viewerVisible;
  const reportingTargetRef = useRef(reportingTarget);
  reportingTargetRef.current = reportingTarget;
  const selectedDealRef = useRef(selectedDeal);
  selectedDealRef.current = selectedDeal;
  const selectedMarketItemRef = useRef(selectedMarketItem);
  selectedMarketItemRef.current = selectedMarketItem;
  const postModalVisibleRef = useRef(postModalVisible);
  postModalVisibleRef.current = postModalVisible;

  const handleGoBack = () => {
    if (viewerVisibleRef.current) {
      setViewerVisible(false);
      setViewerImages([]);
      setViewerIndex(0);
      return;
    }
    if (reportingTargetRef.current) {
      setReportingTarget(null);
      return;
    }
    if (selectedDealRef.current) {
      closeDealModal();
      return;
    }
    if (selectedMarketItemRef.current) {
      setSelectedMarketItem(null);
      closeMarketModal();
      return;
    }
    if (postModalVisibleRef.current) {
      setPostModalVisible(false);
      return;
    }
    if (activeTabRef.current === 'marketplace') {
      setActiveTab('offers');
      return;
    }
    if (navigation?.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'Home' });
    }
  };

  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        if (viewerVisibleRef.current) {
          setViewerVisible(false);
          setViewerImages([]);
          setViewerIndex(0);
          return true;
        }
        if (reportingTargetRef.current) {
          setReportingTarget(null);
          return true;
        }
        if (selectedDealRef.current) {
          closeDealModal();
          return true;
        }
        if (selectedMarketItemRef.current) {
          closeMarketModal();
          return true;
        }
        if (postModalVisibleRef.current) {
          setPostModalVisible(false);
          return true;
        }
        if (activeTabRef.current === 'marketplace') {
          setActiveTab('offers');
          return true;
        }
        return false; // Handled centrally by AppNavigator BackHandler
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }, [navigation])
  );

  const handleShareMarketItem = async (item: MarketItem) => {
    try {
      const title = language === 'en' ? item.title_en : (item.title_te || item.title_en);
      const appUrl = 'https://play.google.com/store/apps/details?id=com.kurnoolone';
      await Share.share({
        message: `🛍️ *${title}*\n💰 Price: ${item.price}\n📍 Location: ${item.area}\n🏷️ Category: ${item.category}\n\nChat with seller & explore more listings on Kurnool One App:\n👉 Download App: ${appUrl}`,
      });
    } catch { }
  };

  const handleShareOffer = async (offer: OfferItem) => {
    try {
      const title = language === 'en' ? offer.title_en : (offer.title_te || offer.title_en);
      const appUrl = 'https://play.google.com/store/apps/details?id=com.kurnoolone';
      await Share.share({
        message: `🔥 *${title}*\n🏷️ ${offer.discountText} at ${offer.businessName}\n📅 ${offer.validUntil}\n\n👉 Grab this deal on Kurnool One App:\n${appUrl}`,
      });
    } catch { }
  };

  useEffect(() => {
    if (route?.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async (forceRefresh = false) => {
    setLoading(true);
    try {
      if (activeTab === 'offers') {
        const data = await fetchOffers(forceRefresh);
        setOffers(data || []);
      } else {
        const liveItems = await fetchMarketplaceItems(forceRefresh);
        setMarketItems(liveItems || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCall = (phone?: string) => {
    if (phone) Linking.openURL(`tel:${phone}`).catch(() => { });
  };

  const handleWhatsApp = (phone?: string, title?: string) => {
    if (phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const waNumber = cleanPhone.startsWith('91') && cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone.slice(-10)}`;
      const msg = title
        ? `Hello, I saw your "${title}" listing on Kurnool One App. Is it available?`
        : `Hello, I found your offer on Kurnool One App.`;
      Linking.openURL(`https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`).catch(() => { });
    }
  };

  const getEffectiveUser = async () => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.uid || parsed.id)) {
          return {
            uid: parsed.uid || parsed.id,
            displayName: parsed.name || parsed.displayName || '',
            phoneNumber: parsed.phone || parsed.phoneNumber || '',
          };
        }
      }
    } catch { }
    return null;
  };

  const handleOpenPostModal = async () => {
    const user = await getEffectiveUser();
    if (!user) {
      Alert.alert(
        language === 'en' ? 'Sign In Required' : 'లాగిన్ అవసరం',
        language === 'en'
          ? 'Please sign in to post and sell items on Kurnool Marketplace.'
          : 'కర్నూలు మార్కెట్‌ప్లేస్‌లో వస్తువులను పోస్ట్ చేయడానికి దయచేసి లాగిన్ అవ్వండి.',
        [
          { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
          { text: language === 'en' ? 'Sign In' : 'లాగిన్', onPress: () => navigation.navigate('MobileFirebaseLogin') },
        ]
      );
      return;
    }
    if (!postPhone && user.phoneNumber) {
      setPostPhone(user.phoneNumber.replace('+91', ''));
    }
    setPostModalVisible(true);
  };

  const handlePickPostImage = async () => {
    if (postImages.length >= 5) {
      Alert.alert('Limit Reached', 'You can attach up to 5 photos per listing.');
      return;
    }
    const pickImage = async () => {
      try {
        const res = await pickImageWithFreeStyleCrop({
          title: language === 'en' ? 'Item Photo' : 'వస్తువు ఫోటో',
          message: language === 'en' ? 'Select photo source with free-style crop:' : 'ఫోటోను ఎంచుకుని మీకు కావలసినట్లు క్రాప్ చేయండి:',
        });
        if (res?.uri) {
          setPostImages(prev => [...prev, res.uri]);
        }
      } catch (e: any) {
        Alert.alert('Error', e.message || 'Could not pick image');
      }
    };

    if (postImages.length >= 1) {
      Alert.alert(
        language === 'en' ? 'Extra Photo Slot' : 'మరిన్ని ఫోటోలు',
        language === 'en'
          ? 'Free slot used (1 photo). Watch a quick partner ad to add up to 5 photos?'
          : '1వ ఫోటో ఉచితం. మరిన్ని ఫోటోలు (5 వరకు) జోడించడానికి చిన్న ప్రకటన చూడాలా?',
        [
          { text: language === 'en' ? 'Cancel' : 'వద్దు', style: 'cancel' },
          {
            text: language === 'en' ? 'Watch Ad & Add' : 'చూసి జోడించండి',
            onPress: () => {
              playRewardedAdForPhotoUnlock(pickImage);
            },
          },
        ]
      );
    } else {
      await pickImage();
    }
  };

  const handleSubmitPost = async () => {
    if (posting) return;
    if (!postTitle.trim() || !postPrice.trim() || !postPhone.trim()) {
      Alert.alert(
        language === 'en' ? 'Required Fields' : 'తప్పనిసరి వివరాలు',
        language === 'en'
          ? 'Please enter Title, Price, and Phone number.'
          : 'దయచేసి శీర్షిక, ధర మరియు ఫోన్ నంబర్‌ను నమోదు చేయండి.'
      );
      return;
    }
    const cleanPriceDigits = postPrice.replace(/[^0-9.]/g, '');
    const numericPrice = Number(cleanPriceDigits);
    if (!cleanPriceDigits || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid numeric price in Rupees (e.g. 15000).');
      return;
    }
    const cleanPhone = postPhone.replace(/[^0-9]/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setPosting(true);
    try {
      let uploaded: string[] = [];
      for (const uri of postImages) {
        if (uri.startsWith('http://') || uri.startsWith('https://')) {
          uploaded.push(uri);
        } else {
          try {
            const u = await uploadOfferImage(uri);
            if (u) uploaded.push(u);
          } catch (imgErr) {
            console.warn('Image upload error:', imgErr);
          }
        }
      }
      const user = await getEffectiveUser();
      const uid = user?.uid || `user_${Date.now()}`;
      await createMarketplaceItem({
        title_en: postTitle.trim(),
        price: postPrice.trim().startsWith('₹') ? postPrice.trim() : `₹${postPrice.trim()}`,
        category: postCategory || 'other',
        condition: postCondition.trim() || 'Used / Pre-owned',
        area: postArea.trim() || 'Kurnool City',
        sellerName: user?.displayName || 'Citizen Seller',
        sellerPhone: cleanPhone,
        sellerWhatsapp: cleanPhone,
        sellerUid: uid,
        description: postDesc.trim() || postTitle.trim(),
        images: uploaded,
        imageUrl: uploaded[0] || '',
        status: 'active',
      });
      Alert.alert('Success! 🛍️', 'Your item is now live on Local Classifieds!');
      setPostModalVisible(false);
      setPostTitle('');
      setPostPrice('');
      setPostCondition('Used / Pre-owned');
      setPostArea('');
      setPostDesc('');
      setPostImages([]);
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit post');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteMyItem = async (itemId: string) => {
    Alert.alert(
      'Remove Listing',
      'Are you sure you want to delete this listing from Kurnool Marketplace?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMarketplaceItem(itemId);
              setMarketItems(prev => prev.filter(i => i.id !== itemId));
              Alert.alert('Deleted', 'Listing removed.');
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to delete listing');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header with Back Navigation */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity onPress={handleGoBack} style={{ padding: 4, marginRight: 2 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {language === 'en' ? 'Local Offers & Classifieds' : 'స్థానిక ఆఫర్లు & క్లాసిఫైడ్స్'}
            </Text>
            <Text style={styles.headerSub}>
              {language === 'en' ? 'Local business offers and free resident classifieds (Kurnool One does not sell items or handle payments)' : 'స్థానిక వ్యాపార ఆఫర్లు మరియు ఉచిత స్థానిక క్లాసిఫైడ్స్'}
            </Text>
          </View>
        </View>
      </View>

      {/* Mode Tabs (Hot Deals & Offers, Kurnool Bazaar) */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          onPress={() => setActiveTab('offers')}
          style={[styles.tabBtn, activeTab === 'offers' && styles.tabBtnActive]}
        >
          <Ionicons name="flame" size={16} color={activeTab === 'offers' ? '#DC2626' : '#6B7280'} />
          <Text style={[styles.tabText, activeTab === 'offers' && { color: '#DC2626', fontWeight: '800' }]}>
            {language === 'en' ? 'Hot Deals & Offers' : 'హాట్ డీల్స్ & ఆఫర్లు'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('marketplace')}
          style={[styles.tabBtn, activeTab === 'marketplace' && styles.tabBtnActive]}
        >
          <Ionicons name="cart" size={16} color={activeTab === 'marketplace' ? '#059669' : '#6B7280'} />
          <Text style={[styles.tabText, activeTab === 'marketplace' && { color: '#059669', fontWeight: '800' }]}>
            {language === 'en' ? 'Local Classifieds' : 'స్థానిక క్లాసిఫైడ్స్'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Compact Hot Deals Search Bar */}
      {activeTab === 'offers' && (
        <View style={{ backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Ionicons name="search" size={16} color="#64748B" />
            <TextInput
              style={{ flex: 1, marginLeft: 7, fontSize: 12, color: '#0F172A', paddingVertical: 2 }}
              placeholder={language === 'en' ? 'Search any shop, service, or discount...' : 'ఏదైనా దుకాణం, సేవ లేదా డిస్కౌంట్ శోధించండి...'}
              placeholderTextColor="#94A3B8"
              value={dealSearchQuery}
              onChangeText={setDealSearchQuery}
            />
            {dealSearchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setDealSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {activeTab === 'marketplace' && (
        <View style={{ backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
          {/* Compact Kurnool Bazaar Search Bar */}
          <View style={{ paddingHorizontal: 12, paddingTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#E2E8F0' }}>
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                style={{ flex: 1, marginLeft: 7, fontSize: 12, color: '#0F172A', paddingVertical: 2 }}
                placeholder={language === 'en' ? 'Search mobiles, bikes, furniture, area...' : 'మొబైల్స్, బైక్‌లు, ఫర్నిచర్ శోధించండి...'}
                placeholderTextColor="#94A3B8"
                value={marketSearchQuery}
                onChangeText={setMarketSearchQuery}
              />
              {marketSearchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setMarketSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>
          {/* Compact 4-Way Seller Filter */}
          <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4 }}>
            {[
              { id: 'all', label: language === 'en' ? 'All' : 'అన్నీ' },
              { id: 'business', label: language === 'en' ? '🏢 Stores' : '🏢 దుకాణాలు' },
              { id: 'professional', label: language === 'en' ? '🔧 Pros' : '🔧 నిపుణులు' },
              { id: 'user', label: language === 'en' ? '👤 Citizens' : '👤 పౌరులు' },
            ].map((f) => {
              const isSel = sellerTypeFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setSellerTypeFilter(f.id as any)}
                  style={{
                    flex: 1,
                    paddingVertical: 5,
                    borderRadius: 8,
                    backgroundColor: isSel ? '#059669' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: isSel ? '#059669' : '#E2E8F0',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: isSel ? '900' : '700', color: isSel ? '#FFFFFF' : '#475569' }}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {MARKET_FILTER_CATEGORIES.map(cat => {
              const isSelected = selectedMarketCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedMarketCategory(cat.id)}
                  style={[styles.filterChip, isSelected && styles.filterChipActiveMarket]}
                >
                  <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                    {language === 'en' ? cat.label_en : cat.label_te}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Content Body */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : activeTab === 'offers' ? (
        <FlatList
          key="deals_landscape_list"
          data={displayedOffers}
          keyExtractor={item => item.id}
          numColumns={1}
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadData(true)} colors={['#DC2626']} />}
          ListHeaderComponent={null}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="pricetag-outline" size={36} color="#DC2626" />
              </View>
              <Text style={styles.emptyTitle}>
                {language === 'en' ? 'No Active Offers Today' : 'ఈ రోజు క్రియాశీల ఆఫర్లు లేవు'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {language === 'en'
                  ? 'Local shops and service pros broadcast push discounts here. Check back soon!'
                  : 'స్థానిక దుకాణాలు త్వరలో ఇక్కడ ఆఫర్లను పోస్ట్ చేస్తాయి.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const offerImages = item.images && item.images.length > 0 ? item.images : item.bannerUrl ? [item.bannerUrl] : [];
            const hasImage = offerImages.length > 0;
            const expired = Boolean((item as any).isExpired);

            return (
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => handleOpenDeal(item)}
                style={[styles.compactDealCard, { position: 'relative', overflow: 'hidden' }, expired && { borderColor: '#CBD5E1' }]}
              >
                {/* Left Thumbnail (92x92) */}
                <View style={styles.compactDealImgWrap}>
                  {hasImage ? (
                    <Image source={{ uri: offerImages[0] }} style={styles.compactDealImg} resizeMode="cover" />
                  ) : (
                    <View style={[styles.compactDealImg, { backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="pricetag" size={26} color="#2563EB" />
                    </View>
                  )}
                  {item.discountText ? (
                    <View style={styles.compactDiscountBadge}>
                      <Text style={styles.compactDiscountBadgeText} numberOfLines={1}>
                        {item.discountText}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Right Details */}
                <View style={styles.compactDealBody}>
                  {/* Store Name + Report Flag */}
                  <View style={styles.compactStoreRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, marginRight: 6 }}>
                      <Ionicons name="storefront" size={12} color="#2563EB" />
                      <Text style={styles.compactStoreName} numberOfLines={1}>
                        {item.businessName}
                      </Text>
                      <Ionicons name="checkmark-circle" size={11} color="#2563EB" />
                    </View>
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setReportingTarget({ id: item.id, title: item.title_en, type: 'deal' });
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      style={{ padding: 2 }}
                    >
                      <Ionicons name="flag-outline" size={13} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>

                  {/* Title + Optional Offer Price */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <Text style={[styles.compactDealTitle, { flex: 1 }]} numberOfLines={2}>
                      {language === 'en' ? item.title_en : (item.title_te || item.title_en)}
                    </Text>
                    {item.offerPrice ? (
                      <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#A7F3D0' }}>
                        <Text style={{ fontSize: 12, fontWeight: '900', color: '#059669' }}>{item.offerPrice}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Expiry & Claim Button */}
                  <View style={styles.compactDealFooter}>
                    <View style={styles.compactExpiryPill}>
                      <Ionicons name="time-outline" size={10} color="#64748B" />
                      <Text style={styles.compactExpiryText} numberOfLines={1}>
                        {item.validUntil || 'Active'}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#F1F5F9', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5 }}>
                        <Ionicons name="eye-outline" size={11} color="#64748B" />
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700' }}>{formatViewCount(item.viewCount)}</Text>
                      </View>
                      <View style={styles.compactClaimBtn}>
                        <Text style={styles.compactClaimBtnText}>
                          {language === 'en' ? 'View Offer' : 'ఆఫర్ చూడండి'}
                        </Text>
                        <Ionicons name="arrow-forward" size={10} color="#FFFFFF" />
                      </View>
                    </View>
                  </View>
                </View>

                {expired && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: 'rgba(15, 23, 42, 0.38)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 10,
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: 'rgba(51, 65, 85, 0.94)',
                        borderWidth: 2,
                        borderColor: '#FFFFFF',
                        paddingHorizontal: 18,
                        paddingVertical: 5,
                        borderRadius: 8,
                        transform: [{ rotate: '-10deg' }],
                      }}
                    >
                      <Text
                        style={{
                          color: '#FFFFFF',
                          fontSize: 14,
                          fontWeight: '900',
                          letterSpacing: 3,
                        }}
                      >
                        EXPIRED
                      </Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      ) : activeTab === 'marketplace' ? (
        <FlatList
          key="market_grid_2"
          data={displayedMarketItems}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 12 }}
          contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} colors={['#059669']} />}
          ListHeaderComponent={null}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIconCircle, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="cart-outline" size={36} color="#059669" />
              </View>
              <Text style={styles.emptyTitle}>
                {language === 'en' ? 'No Items in this Category' : 'ఈ విభాగంలో వస్తువులు లేవు'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {language === 'en'
                  ? 'Citizens and sellers list pre-owned vehicles, phones, and home items here.'
                  : 'పౌరులు తమ సెకండ్ హ్యాండ్ వస్తువులను ఇక్కడ పోస్ట్ చేస్తారు.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const itemImages = item.images && item.images.length > 0 ? item.images : item.imageUrl ? [item.imageUrl] : [];
            const isSold = item.status === 'sold';
            return (
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => handleOpenMarketItem(item)}
                style={[styles.gridCard, isSold && { opacity: 0.8 }]}
              >
                <View style={styles.gridImageWrap}>
                  {itemImages.length > 0 ? (
                    <Image source={{ uri: itemImages[0] }} style={styles.gridImg} resizeMode="cover" />
                  ) : (
                    <View style={[styles.gridImg, { backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="cart-outline" size={28} color="#94A3B8" />
                    </View>
                  )}
                  {isSold && (
                    <View style={styles.soldOverlay}>
                      <View style={styles.soldOverlayBadge}>
                        <Text style={[styles.soldOverlayText, { fontSize: 11 }]}>SOLD</Text>
                      </View>
                    </View>
                  )}
                </View>
                <View style={styles.gridBody}>
                  {/* Price & Seller Source Badge Row */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: '#059669' }}>{item.price}</Text>
                    {item.sourceType === 'business' ? (
                      <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 0.5, borderColor: '#BFDBFE' }}>
                        <Text style={{ fontSize: 9, fontWeight: '800', color: '#1D4ED8' }}>🏢 Store</Text>
                      </View>
                    ) : item.sourceType === 'professional' ? (
                      <View style={{ backgroundColor: '#F0FDF4', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 0.5, borderColor: '#BBF7D0' }}>
                        <Text style={{ fontSize: 9, fontWeight: '800', color: '#15803D' }}>💼 Pro</Text>
                      </View>
                    ) : (
                      <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                        <Text style={{ fontSize: 9, fontWeight: '700', color: '#64748B' }}>👤 Citizen</Text>
                      </View>
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={[styles.gridTitle, { flex: 1, marginRight: 4 }]} numberOfLines={2}>
                      {language === 'en' ? item.title_en : (item.title_te || item.title_en)}
                    </Text>
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setReportingTarget({ id: item.id, title: item.title_en, type: 'marketplace' });
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={{ padding: 2 }}
                    >
                      <Ionicons name="flag-outline" size={12} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.gridSub} numberOfLines={1}>
                    <Ionicons name="location-outline" size={11} color="#6B7280" /> {item.area}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                    <View style={styles.gridTapCue}>
                      <Text style={[styles.gridTapCueText, { color: '#059669' }]}>{language === 'en' ? 'View Details' : 'వివరాలు'}</Text>
                      <Ionicons name="arrow-forward" size={11} color="#059669" />
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#F8FAFC', paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 4 }}>
                      <Ionicons name="eye-outline" size={11} color="#64748B" />
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700' }}>
                        {formatViewCount(item.viewCount)}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      ) : null}

      {/* Floating Action Button (+ Post Offer / + Sell) — maximizes visible feed space */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          if (activeTab === 'offers') {
            Alert.alert(
              language === 'en' ? 'Post an Offer' : 'ఆఫర్‌ను పోస్ట్ చేయండి',
              language === 'en'
                ? 'Are you publishing an offer for a local business or as a professional?'
                : 'మీరు స్థానిక వ్యాపారం లేదా నిపుణుడిగా ఆఫర్‌ను పోస్ట్ చేస్తున్నారా?',
              [
                { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
                { text: language === 'en' ? '🏬 Business / Shop' : '🏬 వ్యాపారం / షాప్', onPress: () => navigation.navigate('ManageBusiness') },
                { text: language === 'en' ? '💼 Professional' : '💼 నిపుణుడు / సర్వీస్', onPress: () => navigation.navigate('ManageProfessional') },
              ]
            );
          } else {
            handleOpenPostModal();
          }
        }}
        style={{
          position: 'absolute',
          right: 16,
          bottom: 108,
          backgroundColor: activeTab === 'offers' ? '#DC2626' : '#059669',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 16,
          paddingVertical: 11,
          borderRadius: 24,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.22,
          shadowRadius: 8,
          elevation: 6,
          zIndex: 20,
        }}
      >
        <Ionicons name={activeTab === 'offers' ? 'flame' : 'add-circle'} size={17} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>
          {activeTab === 'offers'
            ? (language === 'en' ? '+ Post Offer' : '+ ఆఫర్')
            : (language === 'en' ? '+ Sell' : '+ అమ్మండి')}
        </Text>
      </TouchableOpacity>

      {/* Sticky Bottom Community Disclaimer Banner */}
      <View style={styles.stickyDisclaimerWrap}>
        <TouchableOpacity
          onPress={() => setDisclaimerExpanded(!disclaimerExpanded)}
          activeOpacity={0.8}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, paddingRight: 6 }}>
            <Ionicons name="shield-checkmark-outline" size={13} color="#475569" />
            <Text style={styles.stickyDisclaimerText} numberOfLines={disclaimerExpanded ? undefined : 1}>
              {activeTab === 'offers'
                ? (language === 'en'
                  ? (disclaimerExpanded
                    ? 'Merchant Hot Deals: Discounts, pricing, and availability are set directly by respective local stores. Please verify offer terms in-store before purchase.'
                    : 'Merchant Hot Deals · Local store terms apply')
                  : (disclaimerExpanded
                    ? 'వ్యాపార నిబంధనలు వర్తిస్తాయి. తగ్గింపులు మరియు లభ్యత సంబంధిత దుకాణం ద్వారా నిర్ణయించబడతాయి. కొనుగోలుకు ముందు నేరుగా ధృవీకరించుకోండి.'
                    : 'వ్యాపార ఆఫర్లు · దుకాణ నిబంధనలు వర్తిస్తాయి'))
                : (language === 'en'
                  ? (disclaimerExpanded
                    ? 'Local Classifieds Safety: Free local classifieds. Inspect items in person before paying. Kurnool One does not sell items or handle payments.'
                    : 'Local Classifieds · Inspect in person · Free board')
                  : (disclaimerExpanded
                    ? 'కర్నూలు బజార్ భద్రత: వస్తువును నేరుగా పరిశీలించిన తర్వాతే చెల్లించండి. తెలియని వ్యక్తులకు ముందస్తు యూపీఐ చెల్లింపులు చేయవద్దు.'
                    : 'కర్నూలు బజార్ · ముందస్తు యూపీఐ వద్దు · పరిశీలించి కొనండి'))
              }
            </Text>
          </View>
          <Ionicons name={disclaimerExpanded ? "chevron-down" : "chevron-up"} size={13} color="#64748B" />
        </TouchableOpacity>
      </View>

      {/* Offers Bottom Banner Ad */}
      <View style={{ alignItems: 'center', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingVertical: 4 }}>
        <SafeBannerAd unitId={BANNER_AD_UNIT} />
      </View>
      {/* Full-Screen Image Viewer Modal */}
      <Modal
        visible={viewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}
      >
        <SafeAreaView style={styles.viewerOverlay}>
          <StatusBar barStyle="light-content" backgroundColor="#000000" />
          <View style={styles.viewerHeader}>
            <View style={styles.viewerCounterBadge}>
              <Text style={styles.viewerCounterText}>
                {viewerImages.length > 1
                  ? `${viewerIndex + 1} / ${viewerImages.length}`
                  : '1 Photo'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setViewerVisible(false)}
              style={styles.viewerCloseBtn}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.viewerImageContainer}>
            {viewerImages[viewerIndex] ? (
              <Image
                source={{ uri: viewerImages[viewerIndex] }}
                style={styles.viewerImage}
                resizeMode="contain"
              />
            ) : null}

            {viewerImages.length > 1 && (
              <View style={styles.viewerNavRow}>
                <TouchableOpacity
                  disabled={viewerIndex === 0}
                  onPress={() => setViewerIndex(prev => Math.max(0, prev - 1))}
                  style={[styles.viewerNavBtn, viewerIndex === 0 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={viewerIndex === viewerImages.length - 1}
                  onPress={() => setViewerIndex(prev => Math.min(viewerImages.length - 1, prev + 1))}
                  style={[styles.viewerNavBtn, viewerIndex === viewerImages.length - 1 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-forward" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Deal Details Modal */}
      <Modal
        visible={!!selectedDeal}
        animationType="slide"
        onRequestClose={closeDealModal}
      >
        {selectedDeal && (
          <SafeAreaView style={styles.detailsModalContainer}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
            <View style={styles.detailsModalHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.detailsModalTitle} numberOfLines={1}>
                  {selectedDeal.businessName}
                </Text>
                <Text style={styles.detailsModalSub}>
                  {language === 'en' ? 'Hot Deal Details' : 'ఆఫర్ పూర్తి వివరాలు'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handleShareOffer(selectedDeal)}
                  style={styles.detailsModalCloseBtn}
                >
                  <Ionicons name="share-social-outline" size={20} color="#2563EB" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={closeDealModal}
                  style={styles.detailsModalCloseBtn}
                >
                  <Ionicons name="close" size={24} color="#1E293B" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
              showsVerticalScrollIndicator={false}
            >
              {(() => {
                const dealImages = selectedDeal.images && selectedDeal.images.length > 0
                  ? selectedDeal.images
                  : selectedDeal.bannerUrl ? [selectedDeal.bannerUrl] : [];
                if (dealImages.length === 0) return null;
                return (
                  <View style={styles.swipeGalleryWrap}>
                    <ScrollView
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      onMomentumScrollEnd={(e) => {
                        const width = e.nativeEvent.layoutMeasurement.width;
                        if (width > 0) {
                          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
                          setDealPhotoIdx(idx);
                        }
                      }}
                    >
                      {dealImages.map((imgUri, sIdx) => (
                        <TouchableOpacity
                          key={sIdx}
                          activeOpacity={0.95}
                          onPress={() => openImageViewer(dealImages, sIdx)}
                        >
                          <Image source={{ uri: imgUri }} style={styles.swipeGallerySlide} resizeMode="cover" />
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <View style={styles.swipeGalleryCounterPill}>
                      <Ionicons name="images" size={12} color="#FFFFFF" />
                      <Text style={styles.swipeGalleryCounterText}>
                        {dealPhotoIdx + 1} / {dealImages.length}
                      </Text>
                    </View>
                    {dealImages.length > 1 && (
                      <View style={styles.swipeGalleryDotsRow}>
                        {dealImages.map((_, dotIdx) => (
                          <View
                            key={dotIdx}
                            style={[
                              styles.swipeGalleryDot,
                              dotIdx === dealPhotoIdx && styles.swipeGalleryDotActive,
                            ]}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                );
              })()}

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 12, marginBottom: 8 }}>
                {selectedDeal.discountText ? (
                  <View style={{ backgroundColor: '#DC2626', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, flexShrink: 1 }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.3 }} numberOfLines={1}>
                      {selectedDeal.discountText}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F8FAFC', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Ionicons name="time-outline" size={12} color="#64748B" />
                  <Text style={{ fontSize: 11, color: '#475569', fontWeight: '600' }}>
                    {(() => {
                      const raw = (selectedDeal.validUntil || '').trim();
                      if (!raw) return language === 'en' ? 'Limited Period' : 'పరిమిత సమయం';
                      if (language === 'en') {
                        return raw.toLowerCase().startsWith('valid') ? raw : `Valid till ${raw}`;
                      }
                      return `చెల్లుబాటు: ${raw}`;
                    })()}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', flex: 1 }}>
                  {language === 'en' ? selectedDeal.title_en : (selectedDeal.title_te || selectedDeal.title_en)}
                </Text>
                {selectedDeal.offerPrice ? (
                  <View style={{ backgroundColor: '#064E3B', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}>
                    <Text style={{ color: '#34D399', fontWeight: '900', fontSize: 16 }}>{selectedDeal.offerPrice}</Text>
                  </View>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#2563EB', flex: 1 }} numberOfLines={1}>
                  <Ionicons name="storefront-outline" size={14} color="#2563EB" /> {selectedDeal.businessName}
                </Text>
                {selectedDeal.businessId ? (
                  <TouchableOpacity
                    onPress={() => {
                      const targetId = selectedDeal.businessId!;
                      const isProOffer = (selectedDeal.description_en || '').toLowerCase().includes('service offer by');
                      closeDealModal();
                      if (isProOffer) {
                        navigation.navigate('ProfessionalDetail', { proId: targetId });
                      } else {
                        navigation.navigate('BusinessDetail', { businessId: targetId });
                      }
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#BFDBFE' }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#1D4ED8' }}>
                      {language === 'en' ? 'View Profile' : 'ప్రొఫైల్ చూడండి'}
                    </Text>
                    <Ionicons name="arrow-forward" size={12} color="#1D4ED8" />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={{ marginTop: 16 }}>
                <Text style={styles.detailsSectionTitle}>{language === 'en' ? 'Offer Description' : 'ఆఫర్ వివరణ'}</Text>
                <Text style={styles.detailsDescText}>
                  {language === 'en' ? selectedDeal.description_en : (selectedDeal.description_te || selectedDeal.description_en)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setReportingTarget({ id: selectedDeal.id, title: selectedDeal.title_en, type: 'deal' });
                }}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, paddingVertical: 8 }}
              >
                <Ionicons name="flag-outline" size={13} color="#EF4444" />
                <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '700' }}>
                  {language === 'en' ? 'Report issue with this deal' : 'ఈ ఆఫర్‌పై రిపోర్ట్ చేయండి'}
                </Text>
              </TouchableOpacity>

              {/* Real AdMob Native Advanced Ad */}
              <View style={{ marginTop: 14 }}>
                <SafeNativeAd />
              </View>
            </ScrollView>

            {/* Sticky Bottom Actions */}
            <View style={styles.modalStickyBottom}>
              <TouchableOpacity
                onPress={() => selectedDeal.phone && handleCall(selectedDeal.phone)}
                style={styles.stickyBtnCall}
              >
                <Ionicons name="call" size={16} color="#FFFFFF" />
                <Text style={styles.stickyBtnTextCall}>{language === 'en' ? 'Call Merchant' : 'కాల్ చేయండి'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => selectedDeal.phone && handleWhatsApp(selectedDeal.phone, selectedDeal.title_en)}
                style={styles.stickyBtnWa}
              >
                <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
                <Text style={styles.stickyBtnTextWa}>WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        )}
      </Modal>

      {/* Marketplace Item Details Modal */}
      <Modal
        visible={!!selectedMarketItem}
        animationType="slide"
        onRequestClose={closeMarketModal}
      >
        {selectedMarketItem && (
          <SafeAreaView style={styles.detailsModalContainer}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
            <View style={styles.detailsModalHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.detailsModalTitle} numberOfLines={1}>
                  {language === 'en' ? selectedMarketItem.title_en : (selectedMarketItem.title_te || selectedMarketItem.title_en)}
                </Text>
                <Text style={styles.detailsModalSub}>
                  {language === 'en' ? 'Item Details' : 'వస్తువు పూర్తి వివరాలు'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handleShareMarketItem(selectedMarketItem)}
                  style={styles.detailsModalCloseBtn}
                >
                  <Ionicons name="share-social-outline" size={20} color="#059669" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={closeMarketModal}
                  style={styles.detailsModalCloseBtn}
                >
                  <Ionicons name="close" size={24} color="#1E293B" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
              showsVerticalScrollIndicator={false}
            >
              {(() => {
                const itemImages = selectedMarketItem.images && selectedMarketItem.images.length > 0
                  ? selectedMarketItem.images
                  : selectedMarketItem.imageUrl ? [selectedMarketItem.imageUrl] : [];
                if (itemImages.length === 0) return null;
                return (
                  <View style={styles.swipeGalleryWrap}>
                    <ScrollView
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      onMomentumScrollEnd={(e) => {
                        const width = e.nativeEvent.layoutMeasurement.width;
                        if (width > 0) {
                          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
                          setMarketPhotoIdx(idx);
                        }
                      }}
                    >
                      {itemImages.map((imgUri, sIdx) => (
                        <TouchableOpacity
                          key={sIdx}
                          activeOpacity={0.95}
                          onPress={() => openImageViewer(itemImages, sIdx)}
                        >
                          <Image source={{ uri: imgUri }} style={styles.swipeGallerySlide} resizeMode="cover" />
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    {selectedMarketItem.status === 'sold' && (
                      <View style={styles.soldOverlay}>
                        <View style={styles.soldOverlayBadge}>
                          <Text style={styles.soldOverlayText}>🔴 SOLD OUT</Text>
                        </View>
                      </View>
                    )}
                    <View style={styles.swipeGalleryCounterPill}>
                      <Ionicons name="images" size={12} color="#FFFFFF" />
                      <Text style={styles.swipeGalleryCounterText}>
                        {marketPhotoIdx + 1} / {itemImages.length}
                      </Text>
                    </View>
                    {itemImages.length > 1 && (
                      <View style={styles.swipeGalleryDotsRow}>
                        {itemImages.map((_, dotIdx) => (
                          <View
                            key={dotIdx}
                            style={[
                              styles.swipeGalleryDot,
                              dotIdx === marketPhotoIdx && styles.swipeGalleryDotActive,
                            ]}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                );
              })()}

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 8 }}>
                <View style={{ backgroundColor: '#064E3B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                  <Text style={{ color: '#34D399', fontWeight: '900', fontSize: 18 }}>{selectedMarketItem.price}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {selectedMarketItem.sourceType === 'business' ? (
                    <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 0.5, borderColor: '#BFDBFE' }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#1D4ED8' }}>🏢 Store Product</Text>
                    </View>
                  ) : selectedMarketItem.sourceType === 'professional' ? (
                    <View style={{ backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 0.5, borderColor: '#BBF7D0' }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#15803D' }}>💼 Pro Offering</Text>
                    </View>
                  ) : (
                    <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B' }}>👤 Pre-Owned</Text>
                    </View>
                  )}
                  <View style={styles.marketCatPill}>
                    <Text style={[styles.marketCatText, { fontSize: 11 }]}>{selectedMarketItem.category}</Text>
                  </View>
                </View>
              </View>

              <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', marginTop: 4 }}>
                {language === 'en' ? selectedMarketItem.title_en : (selectedMarketItem.title_te || selectedMarketItem.title_en)}
              </Text>

              <View style={[styles.marketMetaRow, { marginTop: 8 }]}>
                <Ionicons name="location-outline" size={14} color="#6B7280" />
                <Text style={[styles.marketMetaText, { fontSize: 13 }]}>{selectedMarketItem.area}</Text>
                <Text style={{ color: '#D1D5DB' }}>•</Text>
                <Text style={[styles.marketMetaText, { fontSize: 13 }]}>{selectedMarketItem.condition}</Text>
              </View>

              <View style={{ marginTop: 16 }}>
                <Text style={styles.detailsSectionTitle}>{language === 'en' ? 'Item Description' : 'వస్తువు వివరణ'}</Text>
                <Text style={styles.detailsDescText}>{selectedMarketItem.description}</Text>
              </View>

              <View style={{ marginTop: 16, padding: 12, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B' }}>
                  {language === 'en' ? 'Seller Name' : 'విక్రేత పేరు'}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 2 }}>
                  {selectedMarketItem.sellerName}
                </Text>
              </View>

              {selectedMarketItem.sellerUid && auth.currentUser?.uid && selectedMarketItem.sellerUid === auth.currentUser.uid && (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity
                    onPress={() => {
                      handleToggleSold(selectedMarketItem);
                      setSelectedMarketItem(null);
                    }}
                    style={[styles.soldToggleBtn, selectedMarketItem.status === 'sold' ? styles.soldToggleBtnReactivate : styles.soldToggleBtnMark, { flex: 1, paddingVertical: 10, justifyContent: 'center' }]}
                  >
                    <Ionicons name={selectedMarketItem.status === 'sold' ? 'refresh-outline' : 'checkmark-done'} size={14} color="#FFFFFF" />
                    <Text style={styles.soldToggleText}>
                      {selectedMarketItem.status === 'sold' ? 'Reactivate as Available' : 'Mark as Sold'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      handleDeleteMyItem(selectedMarketItem.id);
                      setSelectedMarketItem(null);
                    }}
                    style={{ paddingHorizontal: 16, backgroundColor: '#FEE2E2', borderRadius: 8, justifyContent: 'center', alignItems: 'center' }}
                  >
                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                onPress={() => {
                  setReportingTarget({ id: selectedMarketItem.id, title: selectedMarketItem.title_en, type: 'marketplace' });
                }}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, paddingVertical: 8 }}
              >
                <Ionicons name="flag-outline" size={13} color="#EF4444" />
                <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '700' }}>
                  {language === 'en' ? 'Report issue with this listing' : 'ఈ ప్రకటనపై రిపోర్ట్ చేయండి'}
                </Text>
              </TouchableOpacity>

              {/* Native Advanced Ad Container */}
              <View style={{ marginTop: 14 }}>
                <SafeNativeAd />
              </View>
            </ScrollView>

            {/* Sticky Bottom Actions */}
            {selectedMarketItem.status !== 'sold' ? (
              <View style={styles.modalStickyBottom}>
                <TouchableOpacity
                  onPress={() => handleCall(selectedMarketItem.sellerPhone)}
                  style={styles.stickyBtnCall}
                >
                  <Ionicons name="call" size={16} color="#FFFFFF" />
                  <Text style={styles.stickyBtnTextCall}>{language === 'en' ? 'Call Seller' : 'కాల్ చేయండి'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleWhatsApp(selectedMarketItem.sellerWhatsapp || selectedMarketItem.sellerPhone, selectedMarketItem.title_en)}
                  style={styles.stickyBtnWa}
                >
                  <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
                  <Text style={styles.stickyBtnTextWa}>WhatsApp</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.modalStickyBottom, { backgroundColor: '#FEE2E2', justifyContent: 'center' }]}>
                <Text style={{ color: '#DC2626', fontWeight: '900', fontSize: 13 }}>THIS ITEM HAS BEEN SOLD OUT</Text>
              </View>
            )}
          </SafeAreaView>
        )}
      </Modal>

      {/* Post Marketplace Item Modal */}
      <Modal
        visible={postModalVisible}
        animationType="slide"
        onRequestClose={() => setPostModalVisible(false)}
      >
        <SafeAreaView style={styles.postModalContainer}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
          <View style={styles.postModalHeader}>
            <View>
              <Text style={styles.postModalTitle}>
                {language === 'en' ? 'Sell an Item' : 'వస్తువును అమ్మండి'}
              </Text>
              <Text style={styles.postModalSub}>
                {language === 'en' ? 'Post item in Local Classifieds' : 'స్థానిక క్లాసిఫైడ్స్‌లో పోస్ట్ చేయండి'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setPostModalVisible(false)}
              style={styles.postModalCloseBtn}
            >
              <Ionicons name="close" size={24} color="#1E293B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.postModalScroll}
            contentContainerStyle={styles.postModalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Category Selector */}
            <Text style={styles.inputLabel}>
              {language === 'en' ? 'Category' : 'వర్గం'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={styles.categoryChipRow}>
                {['Two-Wheelers', 'Mobiles & Tablets', 'Electronics', 'Home Appliances', 'Furniture', 'Properties & Plots', 'Others'].map(cat => {
                  const isSelected = postCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setPostCategory(cat)}
                      style={[styles.catChip, isSelected && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipText, isSelected && styles.catChipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Title */}
            <Text style={styles.inputLabel}>
              {language === 'en' ? 'Item Title *' : 'వస్తువు పేరు *'}
            </Text>
            <TextInput
              style={styles.textInput}
              placeholder={language === 'en' ? 'e.g., Honda Activa 5G (2020)' : 'ఉదాహరణ: హోండా యాక్టివా 5G'}
              value={postTitle}
              onChangeText={setPostTitle}
              placeholderTextColor="#9CA3AF"
            />

            {/* Price & Condition */}
            <View style={styles.inputRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>
                  {language === 'en' ? 'Price (₹) *' : 'ధర (₹) *'}
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="₹35,000"
                  value={postPrice}
                  onChangeText={setPostPrice}
                  keyboardType="numeric"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.inputLabel}>
                  {language === 'en' ? 'Condition / Specs' : 'పరిస్థితి / వివరాలు'}
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={language === 'en' ? 'e.g. Mint • 1 Yr' : 'ఉదా: కొత్తగా ఉంది'}
                  value={postCondition}
                  onChangeText={setPostCondition}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            {/* Area & Phone */}
            <View style={styles.inputRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>
                  {language === 'en' ? 'Locality / Area' : 'ప్రాంతం'}
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Gandhi Nagar"
                  value={postArea}
                  onChangeText={setPostArea}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.inputLabel}>
                  {language === 'en' ? 'Phone Number *' : 'ఫోన్ నెంబర్ *'}
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="10-digit mobile"
                  value={postPhone}
                  onChangeText={setPostPhone}
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            {/* Description */}
            <Text style={styles.inputLabel}>
              {language === 'en' ? 'Description' : 'వివరాలు'}
            </Text>
            <TextInput
              style={[styles.textInput, { height: 75, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder={language === 'en' ? 'Mention condition, bill/box status, reason for selling...' : 'వస్తువు వివరాలు రాయండి...'}
              value={postDesc}
              onChangeText={setPostDesc}
              multiline
              numberOfLines={3}
              placeholderTextColor="#9CA3AF"
            />

            {/* Photos (1 Free + 4 Rewarded Video Ad Slots) */}
            <Text style={styles.inputLabel}>
              {language === 'en' ? 'Photos (1 Free + 4 Rewarded Ad Slots)' : 'ఫోటోలు (1 ఉచితం + 4 యాడ్ స్లాట్లు)'}
            </Text>
            <View style={styles.photoPickerRow}>
              {postImages.map((uri, idx) => (
                <View key={idx} style={styles.photoThumbWrap}>
                  <Image source={{ uri }} style={styles.photoThumb} />
                  <TouchableOpacity
                    onPress={() => setPostImages(prev => prev.filter((_, i) => i !== idx))}
                    style={styles.photoThumbRemove}
                  >
                    <Ionicons name="close" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
              {postImages.length < 5 && (
                <TouchableOpacity
                  onPress={handlePickPostImage}
                  style={styles.photoAddBtn}
                >
                  <Ionicons name="camera-outline" size={24} color="#059669" />
                  <Text style={styles.photoAddText}>
                    {postImages.length === 0 ? '+ Add Photo' : `+ Unlock #${postImages.length + 1}`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Civic safety banner */}
            <View style={styles.postSafetyNote}>
              <Ionicons name="shield-checkmark" size={16} color="#059669" style={{ marginTop: 2 }} />
              <Text style={styles.postSafetyText}>
                {language === 'en'
                  ? 'Citizens trade directly. Meet in public places and inspect items in person before making any payment.'
                  : 'పౌరులు నేరుగా లావాదేవీలు చేస్తారు. బహిరంగ ప్రదేశాలలో కలవండి మరియు చెల్లింపు చేసే ముందు వస్తువును పరిశీలించండి.'}
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSubmitPost}
              disabled={posting}
              style={[styles.submitPostBtn, posting && { opacity: 0.7 }]}
            >
              {posting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.submitPostBtnText}>
                    {language === 'en' ? 'Publish Item' : 'ఐటెమ్‌ను పబ్లిష్ చేయండి'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Full-Screen Image Viewer Modal (Rendered at root for top z-index and clean stacking) */}
      <Modal
        visible={viewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setViewerVisible(false);
          setViewerImages([]);
          setViewerIndex(0);
        }}
      >
        <SafeAreaView style={styles.viewerOverlay}>
          <StatusBar barStyle="light-content" backgroundColor="#000000" />
          <View style={styles.viewerHeader}>
            <View style={styles.viewerCounterBadge}>
              <Text style={styles.viewerCounterText}>
                {viewerImages.length > 1
                  ? `${viewerIndex + 1} / ${viewerImages.length}`
                  : '1 Photo'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setViewerVisible(false);
                setViewerImages([]);
                setViewerIndex(0);
              }}
              style={styles.viewerCloseBtn}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.viewerImageContainer}>
            {viewerImages[viewerIndex] ? (
              <Image
                source={{ uri: viewerImages[viewerIndex] }}
                style={styles.viewerImage}
                resizeMode="contain"
              />
            ) : null}

            {viewerImages.length > 1 && (
              <View style={styles.viewerNavRow}>
                <TouchableOpacity
                  disabled={viewerIndex === 0}
                  onPress={() => setViewerIndex(prev => Math.max(0, prev - 1))}
                  style={[styles.viewerNavBtn, viewerIndex === 0 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={viewerIndex === viewerImages.length - 1}
                  onPress={() => setViewerIndex(prev => Math.min(viewerImages.length - 1, prev + 1))}
                  style={[styles.viewerNavBtn, viewerIndex === viewerImages.length - 1 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-forward" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Report Modal */}
      {reportingTarget && (
        <ReportModal
          visible={!!reportingTarget}
          onClose={() => setReportingTarget(null)}
          targetId={reportingTarget.id}
          targetTitle={reportingTarget.title}
          reportType={reportingTarget.type}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  headerTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', letterSpacing: -0.5 },
  headerSub: { fontSize: 11, color: '#6B7280', fontWeight: '500', marginTop: 1 },
  tabContainer: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 6, marginBottom: 2,
    backgroundColor: '#E5E7EB', borderRadius: 12, padding: 2.5,
  },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 7, borderRadius: 9,
  },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#6B7280' },
  offerCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: '#F3F4F6', shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  offerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  discountBadge: {
    backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: '#FECACA',
  },
  discountText: { fontSize: 12, fontWeight: '900', color: '#DC2626' },
  validUntil: { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },
  offerTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 4 },
  bizName: { fontSize: 13, fontWeight: '700', color: '#2563EB', marginTop: 4 },
  offerDesc: { fontSize: 13, color: '#4B5563', lineHeight: 18, marginTop: 6 },
  cardActionsRow: {
    flexDirection: 'row', gap: 10, marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 10,
  },
  actionBtnCall: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#2563EB', paddingVertical: 10, borderRadius: 10,
  },
  actionBtnTextCall: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  actionBtnWa: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#16A34A', paddingVertical: 10, borderRadius: 10,
  },
  actionBtnTextWa: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  marketCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, marginBottom: 14,
    overflow: 'hidden', borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  marketImg: { width: '100%', height: 160 },
  marketBody: { padding: 14 },
  priceBadge: {
    backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: '#BBF7D0',
  },
  priceBadgeText: { fontSize: 15, fontWeight: '900', color: '#15803D' },
  marketCatPill: {
    backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  marketCatText: { fontSize: 10, fontWeight: '700', color: '#475569' },
  marketTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 6 },
  marketMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  marketMetaText: { fontSize: 11, color: '#6B7280' },
  marketDesc: { fontSize: 12, color: '#4B5563', lineHeight: 17, marginTop: 6 },
  sellerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10,
  },
  sellerName: { fontSize: 12, fontWeight: '700', color: '#374151' },
  actionBtnCallSmall: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#2563EB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  actionBtnTextCallSmall: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  actionBtnWaSmall: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#16A34A', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  actionBtnTextWaSmall: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  eventCard: {
    backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 16,
    overflow: 'hidden', borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  eventPoster: { width: '100%', height: 160 },
  eventBody: { padding: 16 },
  eventDatePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  eventDateText: { fontSize: 11, fontWeight: '800', color: '#1E40AF' },
  entryPill: {
    backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  entryText: { fontSize: 10, fontWeight: '800', color: '#4B5563' },
  eventTitle: { fontSize: 17, fontWeight: '900', color: '#111827', marginTop: 8 },
  eventInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  eventInfoText: { fontSize: 12, color: '#4B5563', flex: 1 },
  organizerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10,
  },
  organizerText: { fontSize: 12, color: '#6B7280', flex: 1 },
  contactOrgBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#2563EB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  contactOrgText: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  emptyContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 60, paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17, fontWeight: '800', color: '#1F2937', textAlign: 'center', marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13, color: '#6B7280', textAlign: 'center', lineHeight: 20, maxWidth: 280,
  },
  stickyDisclaimerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  stickyDisclaimerText: {
    flex: 1,
    fontSize: 10,
    color: '#64748B',
    lineHeight: 14,
    fontWeight: '500',
  },
  dealImageWrap: {
    width: '100%',
    height: 160,
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  dealBannerImg: {
    width: '100%',
    height: '100%',
  },
  marketImgWrap: {
    width: '100%',
    height: 190,
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  imageZoomBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  imageZoomBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  actionBtnShare: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionBtnTextShare: {
    color: '#4B5563',
    fontWeight: '700',
    fontSize: 12,
  },
  actionBtnShareSmall: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
  },
  viewerCounterBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  viewerCounterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  viewerCloseBtn: {
    padding: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 20,
  },
  viewerImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  viewerImage: {
    width: '100%',
    height: '100%',
  },
  viewerNavRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewerNavBtn: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postModalContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  postModalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  postModalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  postModalSub: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  postModalCloseBtn: { padding: 4 },
  postModalScroll: { flex: 1 },
  postModalScrollContent: { padding: 16, paddingBottom: 40 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6, marginTop: 4 },
  categoryChipRow: { flexDirection: 'row', gap: 8 },
  catChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB',
  },
  catChipActive: { backgroundColor: '#ECFDF5', borderColor: '#059669' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  catChipTextActive: { color: '#059669', fontWeight: '800' },
  inputRow: { flexDirection: 'row', marginBottom: 12 },
  textInput: {
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13,
    color: '#111827', marginBottom: 12,
  },
  photoPickerRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  photoThumbWrap: { width: 80, height: 80, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  photoThumb: { width: '100%', height: '100%' },
  photoThumbRemove: {
    position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.6)',
    width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  photoAddBtn: {
    width: 80, height: 80, borderRadius: 10, borderWidth: 1.5,
    borderStyle: 'dashed', borderColor: '#059669', backgroundColor: '#ECFDF5',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  photoAddText: { fontSize: 9, fontWeight: '700', color: '#059669', textAlign: 'center' },
  postSafetyNote: {
    flexDirection: 'row', gap: 8, backgroundColor: '#F0FDF4', padding: 12,
    borderRadius: 12, borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16,
  },
  postSafetyText: { flex: 1, fontSize: 11, color: '#166534', lineHeight: 16 },
  submitPostBtn: {
    backgroundColor: '#059669', paddingVertical: 14, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  submitPostBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  filterScroll: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 7,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActiveDeals: {
    backgroundColor: '#DC2626',
    borderColor: '#B91C1C',
  },
  filterChipActiveMarket: {
    backgroundColor: '#059669',
    borderColor: '#047857',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  soldOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  soldOverlayBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '-8deg' }],
  },
  soldOverlayText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  soldPill: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  soldPillText: {
    color: '#DC2626',
    fontWeight: '900',
    fontSize: 10,
  },
  soldToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  soldToggleBtnMark: {
    backgroundColor: '#DC2626',
  },
  soldToggleBtnReactivate: {
    backgroundColor: '#059669',
  },
  soldToggleText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  // Compact 2-column Grid Styles
  gridCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
  },
  gridImageWrap: {
    width: '100%',
    height: 125,
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  gridImg: {
    width: '100%',
    height: '100%',
  },
  gridDiscountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#DC2626',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  gridDiscountBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 0.3,
  },
  gridPriceBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  gridPriceBadgeText: {
    color: '#34D399',
    fontWeight: '900',
    fontSize: 12,
  },
  gridBody: {
    padding: 9,
  },
  gridTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 17,
    minHeight: 34,
  },
  gridSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  gridTapCue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  gridTapCueText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
  },
  // Details Modal Styles
  detailsModalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  detailsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  detailsModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
  },
  detailsModalSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  detailsModalCloseBtn: {
    padding: 4,
  },
  detailsModalImageWrap: {
    width: '100%',
    height: 230,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailsModalImage: {
    width: '100%',
    height: '100%',
  },
  detailsSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  detailsDescText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#1E293B',
  },
  // Native Advanced Ad Box
  nativeAdBox: {
    marginTop: 20,
    padding: 14,
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  nativeAdPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#D97706',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nativeAdPillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  nativeAdTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  nativeAdDesc: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 2,
    lineHeight: 15,
  },
  // Modal Sticky Bottom Action Bar
  modalStickyBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  stickyBtnCall: {
    flex: 1,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  stickyBtnTextCall: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  stickyBtnWa: {
    flex: 1,
    backgroundColor: '#16A34A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  stickyBtnTextWa: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  // Landscape Deal Styles
  dealsHeaderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  dealsHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#991B1B',
  },
  dealsHeaderSub: {
    fontSize: 10,
    color: '#B91C1C',
    marginTop: 1,
  },
  postDealBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  postDealBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  landscapeDealCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  landscapeImgWrap: {
    width: '100%',
    height: 165,
    position: 'relative',
    backgroundColor: '#1E293B',
  },
  landscapeImg: {
    width: '100%',
    height: '100%',
  },
  modernDiscountPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modernDiscountText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  modernExpiryPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modernExpiryText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  dealCardBottom: {
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  dealCardBottomTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
    lineHeight: 20,
  },
  dealCardStoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  dealCardStoreName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  compactDealCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  compactDealImgWrap: {
    width: 92,
    height: 92,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  compactDealImg: {
    width: '100%',
    height: '100%',
  },
  compactDiscountBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#DC2626',
    paddingVertical: 2,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  compactDiscountBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  compactDealBody: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
    minHeight: 88,
  },
  compactStoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compactStoreName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    flex: 1,
  },
  compactDealTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 17,
    marginVertical: 4,
  },
  compactDealFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  compactExpiryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxWidth: '55%',
  },
  compactExpiryText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#64748B',
  },
  compactClaimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  compactClaimBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  dealCardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dealClaimBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  dealClaimBtnPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  dealCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dealCallBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  dealWaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dealWaBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  dealClaimPill: {
    marginLeft: 'auto',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dealClaimPillText: {
    color: '#1D4ED8',
    fontWeight: '800',
    fontSize: 11,
  },
  // Text-Only Deal Styles: Vibrant Gradient Fallback
  textOnlyDealWrap: {
    padding: 18,
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    minHeight: 140,
    justifyContent: 'space-between',
  },
  textOnlyDiscountBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  textOnlyDiscountText: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  textOnlyValidityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  textOnlyValidityText: {
    fontSize: 10,
    color: '#DBEAFE',
    fontWeight: '600',
  },
  textOnlyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    marginVertical: 10,
    lineHeight: 22,
  },
  textOnlyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  textOnlyMerchant: {
    fontSize: 12,
    color: '#DBEAFE',
    fontWeight: '700',
    flex: 1,
  },
  textOnlyTapCue: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  textOnlyTapCueText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  // Swipeable Gallery Carousel Styles
  swipeGalleryWrap: {
    width: '100%',
    height: 250,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
  },
  swipeGallerySlide: {
    width: SCREEN_WIDTH - 32,
    height: 250,
  },
  swipeGalleryCounterPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  swipeGalleryCounterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  swipeGalleryDotsRow: {
    position: 'absolute',
    bottom: 10,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  swipeGalleryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  swipeGalleryDotActive: {
    backgroundColor: '#FFFFFF',
    width: 14,
  },
});
