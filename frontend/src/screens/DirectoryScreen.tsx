import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, Image, ActivityIndicator, StatusBar, Linking, StyleSheet, Modal, ScrollView, RefreshControl, BackHandler,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { SafeBannerAd } from '../components/SafeBannerAd';
import { getAdUnitId } from '../config/ads';
import {
  MASTER_CATEGORIES, PROFESSIONAL_CATEGORIES, fetchBusinesses, fetchProfessionals,
  BusinessItem, ProfessionalItem, CategoryItem,
} from '../services/directoryService';

const BANNER_AD_UNIT = getAdUnitId('BANNER_DIRECTORY');

export default function DirectoryScreen({ route, navigation }: any) {
  const { initialCategory, initialTab } = route.params || {};
  const { language } = useLanguage();
  const insets = useSafeAreaInsets();

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'businesses' | 'professionals'>(
    initialTab === 'professionals' ? 'professionals' : 'businesses'
  );
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalItem[]>([]);
  const [totalBizCount, setTotalBizCount] = useState<number | null>(null);
  const [totalProCount, setTotalProCount] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;
  const searchQueryRef = useRef(searchQuery);
  searchQueryRef.current = searchQuery;

  // Consolidated initial preload for tab counts (avoids duplicate mount queries)
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchBusinesses('all', '').catch(() => []),
      fetchProfessionals('all', '').catch(() => []),
    ]).then(([bList, pList]) => {
      if (!active) return;
      setTotalBizCount(bList.length);
      setTotalProCount(pList.length);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (route.params?.initialTab === 'professionals') {
      setActiveTab('professionals');
    } else if (route.params?.initialTab === 'businesses') {
      setActiveTab('businesses');
    }
    if (route.params?.initialCategory) {
      setSelectedCategory(route.params.initialCategory);
      setSelectedSubcategory('all');
    }
  }, [route.params?.initialTab, route.params?.initialCategory, route.params?.timestamp]);

  const loadData = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const currentTab = activeTabRef.current;
      const currentCat = selectedCategoryRef.current;
      const currentSearch = searchQueryRef.current;
      if (currentTab === 'businesses') {
        const data = await fetchBusinesses(currentCat, currentSearch, forceRefresh);
        setBusinesses(data);
      } else {
        const data = await fetchProfessionals(currentCat, currentSearch, forceRefresh);
        setProfessionals(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const isFirstMountRef = useRef(true);
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    loadData(false);
  }, [selectedCategory, activeTab, loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
      const backAction = () => {
        if (selectedCategoryRef.current !== 'all') {
          setSelectedCategory('all');
          setSelectedSubcategory('all');
          return true;
        }
        if (searchQueryRef.current.trim().length > 0) {
          handleSearch('');
          return true;
        }
        navigation.navigate('Home');
        return true;
      };
      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }, [navigation, loadData])
  );

  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (activeTab === 'businesses') {
      const data = await fetchBusinesses(selectedCategory, text);
      setBusinesses(data);
    } else {
      const data = await fetchProfessionals(selectedCategory, text);
      setProfessionals(data);
    }
  };

  const currentCategoryObj = MASTER_CATEGORIES.find(c => c.id === selectedCategory);

  const handleCall = (phone: string) => {
    if (phone) Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  const handleWhatsApp = (phone: string) => {
    if (phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const waNumber =
        cleanPhone.length === 12 && cleanPhone.startsWith('91')
          ? cleanPhone
          : `91${cleanPhone.slice(-10)}`;
      const msg = encodeURIComponent(
        'Hello, I found your listing on Kurnool One.\n\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone'
      );
      Linking.openURL(`https://wa.me/${waNumber}?text=${msg}`).catch(() => {});
    }
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.container, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 0) }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {language === 'en' ? 'Kurnool Businesses' : 'కర్నూలు వ్యాపారాలు'}
          </Text>
          <Text style={styles.headerSub}>
            {language === 'en' ? 'Commercial Businesses & Professional Profiles' : 'వ్యాపారాలు & నిపుణుల ప్రొఫైళ్లు'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate(activeTab === 'professionals' ? 'RegisterProfessional' : 'RegisterBusiness')}
          style={styles.addBizBtn}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBizText}>
            {activeTab === 'professionals'
              ? (language === 'en' ? 'List Yourself' : 'నమోదు')
              : (language === 'en' ? 'List Shop' : 'నమోదు')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Input with Integrated Category Filter Icon */}
      <View style={styles.searchBarContainer}>
        <Ionicons name="search" size={18} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder={language === 'en' ? 'Search by name, category or service...' : 'పేరు, వర్గం లేదా సేవ ద్వారా వెతకండి...'}
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')} style={{ padding: 4 }}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => setShowCategoryModal(true)}
          style={[
            styles.filterIconBtn,
            selectedCategory !== 'all' && styles.filterIconBtnActive,
          ]}
        >
          <Ionicons
            name={selectedCategory !== 'all' ? 'funnel' : 'funnel-outline'}
            size={16}
            color={selectedCategory !== 'all' ? '#FFFFFF' : '#2563EB'}
          />
        </TouchableOpacity>
      </View>

      {/* Mode Tabs: Businesses vs Skilled Professionals */}
      <View style={styles.typeTabsContainer}>
        <TouchableOpacity
          onPress={() => { setActiveTab('businesses'); setSelectedCategory('all'); }}
          style={[styles.typeTab, activeTab === 'businesses' && styles.typeTabActive]}
        >
          <Ionicons
            name="business"
            size={15}
            color={activeTab === 'businesses' ? '#2563EB' : '#6B7280'}
          />
          <Text style={[styles.typeTabText, activeTab === 'businesses' && styles.typeTabTextActive]}>
            {language === 'en' ? 'Shops & Businesses' : 'వ్యాపారాలు'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { setActiveTab('professionals'); setSelectedCategory('all'); }}
          style={[styles.typeTab, activeTab === 'professionals' && styles.typeTabActive]}
        >
          <Ionicons
            name="hammer"
            size={15}
            color={activeTab === 'professionals' ? '#2563EB' : '#6B7280'}
          />
          <Text style={[styles.typeTabText, activeTab === 'professionals' && styles.typeTabTextActive]}>
            {language === 'en' ? 'Professionals' : 'వృత్తి నిపుణులు'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Category Horizontal Filter (Businesses & Professionals) */}
      <View style={styles.categoryScrollWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={
            activeTab === 'professionals'
              ? [{ id: 'all', name_en: 'All Pros', name_te: 'అందరూ' }, ...PROFESSIONAL_CATEGORIES]
              : [{ id: 'all', name_en: 'All Shops', name_te: 'అన్నీ' }, ...MASTER_CATEGORIES]
          }
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 6, gap: 6 }}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item.id;
            const catColor = (item as any).color || '#2563EB';
            const catBg = (item as any).bgLight || '#EFF6FF';
            return (
              <TouchableOpacity
                onPress={() => {
                  setSelectedCategory(item.id);
                  setSelectedSubcategory('all');
                }}
                style={[
                  styles.categoryChip,
                  isSelected
                    ? { backgroundColor: catColor, borderColor: catColor }
                    : { backgroundColor: catBg, borderColor: `${catColor}30` }
                ]}
              >
                {item.id === 'chicken_mutton_center' ? (
                  <MaterialCommunityIcons
                    name="food-drumstick"
                    size={13}
                    color={isSelected ? '#FFFFFF' : catColor}
                    style={{ marginRight: 5 }}
                  />
                ) : (item as any).icon && item.id !== 'all' ? (
                  <Ionicons
                    name={(item as any).icon}
                    size={13}
                    color={isSelected ? '#FFFFFF' : catColor}
                    style={{ marginRight: 5 }}
                  />
                ) : null}
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected ? styles.categoryChipTextActive : { color: isSelected ? '#FFFFFF' : catColor },
                  ]}
                >
                  {language === 'en' ? item.name_en : item.name_te}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* List Content */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : activeTab === 'businesses' ? (
        <FlatList
          data={businesses}
          keyExtractor={item => item.id}
          removeClippedSubviews
          windowSize={5}
          maxToRenderPerBatch={8}
          initialNumToRender={8}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadData(true)} colors={['#2563EB']} />}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const coverUri = item.thumbnailUrl || item.logoUrl || item.coverImage || item.bannerUrl || (item.images && item.images.length > 0 ? item.images[0] : null);
            const bizCat = MASTER_CATEGORIES.find(c => c.id === item.categoryId);
            const catColor = bizCat?.color || '#2563EB';
            const catBg = bizCat?.bgLight || '#EFF6FF';
            const catIcon = (bizCat?.icon as any) || 'storefront';
            
            const isBizExpired = item.planExpiresAt ? new Date(item.planExpiresAt).getTime() < Date.now() : false;
            const isFeatured = !isBizExpired && (item.tier === 'featured' || item.tier === 'premium' || item.planId === 'yearly' || item.planId === 'premium' || (item.planId as any) === 'biz_premium');
            const isVerified = !isBizExpired && !isFeatured && (item.verificationBadge === 'verified_business' || item.paymentStatus === 'paid' || (item as any).tier === 'standard');

            return (
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => navigation.navigate('BusinessDetail', { businessId: item.id })}
                style={[
                  styles.compactBizCard,
                  isFeatured ? styles.cardFeatured : isVerified ? styles.cardVerified : styles.cardBasic,
                ]}
              >
                {/* Left Thumbnail or Icon */}
                <View style={styles.compactBizLeft}>
                  {coverUri ? (
                    <Image source={{ uri: coverUri }} style={styles.compactBizImg} resizeMode="cover" />
                  ) : (
                    <View style={[styles.compactBizFallback, { backgroundColor: catBg }]}>
                      <Ionicons name={catIcon} size={32} color={catColor} />
                    </View>
                  )}
                  {isFeatured ? (
                    <View style={styles.featuredBadgePill}>
                      <Text style={styles.featuredBadgePillText}>👑 FEATURED</Text>
                    </View>
                  ) : null}
                </View>

                {/* Right Details */}
                <View style={styles.compactBizRight}>
                  {/* Title & Verified / Crown Icon */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={[styles.compactBizTitle, isFeatured && { color: '#92400E' }]} numberOfLines={1}>
                      {language === 'en' ? item.name_en : (item.name_te || item.name_en)}
                    </Text>
                    {isFeatured ? (
                      <Ionicons name="sparkles" size={15} color="#D97706" />
                    ) : isVerified ? (
                      <Ionicons name="checkmark-circle" size={15} color="#2563EB" />
                    ) : null}
                  </View>

                  {/* Category Pill & Rating */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
                    <View style={[styles.compactCatPill, { backgroundColor: catBg, borderColor: `${catColor}30` }]}>
                      <Text style={[styles.compactCatText, { color: catColor }]} numberOfLines={1}>
                        {language === 'en' ? (bizCat?.name_en || item.customCategory || 'Business') : (bizCat?.name_te || item.customCategory || 'వ్యాపారం')}
                      </Text>
                    </View>

                    {item.ratingCount && item.ratingCount > 0 ? (
                      <View style={styles.compactRatingRow}>
                        <Ionicons name="star" size={11} color="#F59E0B" />
                        <Text style={styles.compactRatingScore}>{Number(item.ratingAvg || 0).toFixed(1)}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Location Landmark */}
                  <Text style={styles.compactBizAddress} numberOfLines={2}>
                    <Ionicons name="location-outline" size={11} color="#64748B" /> {item.landmark ? `${item.landmark}, ` : ''}{item.address}
                  </Text>

                  {/* Action Buttons: 1-Tap Call & WhatsApp */}
                  <View style={styles.compactActionRow}>
                    <TouchableOpacity
                      onPress={() => handleCall(item.phone)}
                      style={[styles.compactCallBtn, isFeatured && { backgroundColor: '#D97706' }]}
                    >
                      <Ionicons name="call" size={11} color="#FFFFFF" />
                      <Text style={styles.compactCallBtnText}>Call</Text>
                    </TouchableOpacity>

                    {(isFeatured || isVerified) && (item.whatsapp || item.phone) && (
                      <TouchableOpacity
                        onPress={() => handleWhatsApp((item.whatsapp || item.phone)!)}
                        style={styles.compactWaBtn}
                      >
                        <Ionicons name="logo-whatsapp" size={12} color="#FFFFFF" />
                        <Text style={styles.compactWaBtnText}>WhatsApp</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      onPress={() => navigation.navigate('BusinessDetail', { businessId: item.id })}
                      style={styles.compactViewBtn}
                    >
                      <Text style={styles.compactViewBtnText}>Details &rarr;</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="search-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>
                {language === 'en' ? 'No businesses found' : 'వ్యాపారాలు కనిపించలేదు'}
              </Text>
              <Text style={styles.emptySub}>
                {language === 'en' ? 'Try searching another category or keyword.' : 'మరొక వర్గాన్ని శోధించండి.'}
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={professionals}
          keyExtractor={item => item.id}
          removeClippedSubviews
          windowSize={5}
          maxToRenderPerBatch={8}
          initialNumToRender={8}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadData(true)} colors={['#0D9488']} />}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const proCat = PROFESSIONAL_CATEGORIES.find(c => c.id === item.category || c.name_en === item.category);
            const catColor = proCat?.color || '#0D9488';
            const catBg = proCat?.bgLight || '#F0FDFA';
            const catIcon = (proCat?.icon as any) || 'briefcase';

            const isProExpired = (item as any).planExpiresAt ? new Date((item as any).planExpiresAt).getTime() < Date.now() : false;
            const isFeatured = !isProExpired && (item.tier === 'featured' || item.planId === 'yearly' || item.planId === 'elite' || item.planId === 'premium' || item.planId === 'pro_elite' || item.planId === 'pro_premium');
            const isVerified = !isProExpired && !isFeatured && ((item as any).paymentStatus === 'paid' || item.tier === 'standard' || item.planId === 'standard' || item.planId === 'pro_standard');

            return (
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => navigation.navigate('ProfessionalDetail', { pro: item })}
                style={[
                  styles.compactBizCard,
                  isFeatured ? styles.cardFeatured : isVerified ? styles.cardVerified : styles.cardBasic,
                ]}
              >
                {/* Left Thumbnail / Avatar */}
                <View style={styles.compactBizLeft}>
                  {item.avatarUrl ? (
                    <Image source={{ uri: item.avatarUrl }} style={styles.compactBizImg} resizeMode="cover" />
                  ) : (
                    <View style={[styles.compactBizFallback, { backgroundColor: catBg }]}>
                      <Text style={[styles.proInitialText, { color: catColor }]}>{(item.fullName || 'P').charAt(0)}</Text>
                    </View>
                  )}
                  {isFeatured ? (
                    <View style={styles.featuredBadgePill}>
                      <Text style={styles.featuredBadgePillText}>👑 TOP PRO</Text>
                    </View>
                  ) : null}
                </View>

                {/* Right Details */}
                <View style={styles.compactBizRight}>
                  {/* Name & Badge */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={[styles.compactBizTitle, isFeatured && { color: '#92400E' }]} numberOfLines={1}>
                      {item.fullName}
                    </Text>
                    {isFeatured ? (
                      <Ionicons name="sparkles" size={15} color="#D97706" />
                    ) : isVerified ? (
                      <Ionicons name="checkmark-circle" size={15} color="#2563EB" />
                    ) : null}
                  </View>

                  {/* Category Pill & Rating */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
                    <View style={[styles.compactCatPill, { backgroundColor: catBg, borderColor: `${catColor}30` }]}>
                      <Text style={[styles.compactCatText, { color: catColor }]} numberOfLines={1}>
                        {language === 'en' ? (proCat?.name_en || item.category) : (proCat?.name_te || item.categoryName_te || item.category)}
                      </Text>
                    </View>

                    {item.ratingCount && item.ratingCount > 0 ? (
                      <View style={styles.compactRatingRow}>
                        <Ionicons name="star" size={11} color="#F59E0B" />
                        <Text style={styles.compactRatingScore}>{Number(item.ratingAvg || 0).toFixed(1)}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Experience & Charges */}
                  <Text style={styles.compactBizAddress} numberOfLines={2}>
                    <Ionicons name="time-outline" size={11} color="#64748B" /> {item.experienceYears} Yrs Exp • {item.visitingCharges ? `Visit: ${item.visitingCharges}` : 'Kurnool'}
                  </Text>

                  {/* Action Buttons: 1-Tap Call & WhatsApp */}
                  <View style={styles.compactActionRow}>
                    <TouchableOpacity
                      onPress={() => handleCall(item.phone)}
                      style={[styles.compactCallBtn, { backgroundColor: '#0D9488' }, isFeatured && { backgroundColor: '#D97706' }]}
                    >
                      <Ionicons name="call" size={11} color="#FFFFFF" />
                      <Text style={styles.compactCallBtnText}>Call</Text>
                    </TouchableOpacity>

                    {(isFeatured || isVerified) && (item.whatsapp || item.phone) && (
                      <TouchableOpacity
                        onPress={() => handleWhatsApp((item.whatsapp || item.phone)!)}
                        style={styles.compactWaBtn}
                      >
                        <Ionicons name="logo-whatsapp" size={12} color="#FFFFFF" />
                        <Text style={styles.compactWaBtnText}>WhatsApp</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      onPress={() => navigation.navigate('ProfessionalDetail', { pro: item })}
                      style={styles.compactViewBtn}
                    >
                      <Text style={styles.compactViewBtnText}>Profile &rarr;</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="construct-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>
              {language === 'en' ? 'No professionals found' : 'నిపుణులు కనిపించలేదు'}
            </Text>
            <Text style={styles.emptySub}>
              {language === 'en' ? 'Try searching another category or keyword.' : 'మరొక వర్గాన్ని శోధించండి.'}
            </Text>
          </View>
        }
      />
    )}

      {/* Category Dropdown Selection Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
                  {activeTab === 'professionals' ? 'Select Profession' : 'Select Business Category'}
                </Text>
                <Text style={{ fontSize: 12, color: '#6B7280' }}>
                  Filter Kurnool {activeTab === 'professionals' ? 'experts & technicians' : 'commercial shops'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)} style={{ padding: 4 }}>
                <Ionicons name="close-circle" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Option to view all */}
              <TouchableOpacity
                onPress={() => {
                  setSelectedCategory('all');
                  setShowCategoryModal(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  marginBottom: 6,
                  backgroundColor: selectedCategory === 'all' ? '#EFF6FF' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: selectedCategory === 'all' ? '#BFDBFE' : '#F3F4F6',
                }}
              >
                <Ionicons name="apps" size={20} color={selectedCategory === 'all' ? '#2563EB' : '#6B7280'} />
                <Text style={{ marginLeft: 12, fontSize: 14, fontWeight: selectedCategory === 'all' ? '800' : '600', color: selectedCategory === 'all' ? '#1D4ED8' : '#374151', flex: 1 }}>
                  {activeTab === 'professionals' ? 'All Professionals & Specialists' : 'All Commercial Categories'}
                </Text>
                {selectedCategory === 'all' && (
                  <Ionicons name="checkmark-circle" size={18} color="#2563EB" />
                )}
              </TouchableOpacity>

              {(activeTab === 'professionals' ? PROFESSIONAL_CATEGORIES : MASTER_CATEGORIES).map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setSelectedCategory(cat.id);
                      setShowCategoryModal(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      paddingHorizontal: 14,
                      borderRadius: 12,
                      marginBottom: 6,
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                      borderWidth: 1,
                      borderColor: isSelected ? '#BFDBFE' : '#F3F4F6',
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        backgroundColor: `${(cat as any).color || '#2563EB'}18`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons
                        name={(cat.icon as any) || 'pricetag'}
                        size={19}
                        color={(cat as any).color || '#2563EB'}
                      />
                    </View>
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: isSelected ? '800' : '600', color: isSelected ? '#1D4ED8' : '#1F2937' }}>
                        {language === 'en' ? cat.name_en : cat.name_te}
                      </Text>
                      {cat.name_te && language === 'en' ? (
                        <Text style={{ fontSize: 11, color: '#9CA3AF' }}>{cat.name_te}</Text>
                      ) : null}
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={18} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  headerTitle: { fontSize: 21, fontWeight: '900', color: '#1D4ED8', letterSpacing: -0.5 },
  headerSub: { fontSize: 11, color: '#6B7280', fontWeight: '500', marginTop: 2 },
  addBizBtn: {
    backgroundColor: '#2563EB', flexDirection: 'row', alignItems: 'center',
    gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18,
  },
  addBizText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  searchBarContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    marginHorizontal: 16, marginTop: 8, paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB',
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13.5, color: '#111827' },
  filterIconBtn: {
    backgroundColor: '#EFF6FF',
    padding: 6.5,
    borderRadius: 8,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterIconBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  typeTabsContainer: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 7,
    backgroundColor: '#E5E7EB', borderRadius: 10, padding: 2.5,
  },
  typeTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 6, borderRadius: 8,
  },
  typeTabActive: { backgroundColor: '#FFFFFF' },
  typeTabText: { fontSize: 12.5, fontWeight: '600', color: '#6B7280' },
  typeTabTextActive: { color: '#2563EB', fontWeight: '800' },
  categoryScrollWrap: { marginTop: 4, backgroundColor: '#FFFFFF' },
  categoryChip: {
    paddingHorizontal: 12, paddingVertical: 5.5, borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  categoryChipActive: { backgroundColor: '#2563EB' },
  categoryChipText: { fontSize: 11.5, fontWeight: '700', color: '#4B5563' },
  categoryChipTextActive: { color: '#FFFFFF' },
  compactBizCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardBasic: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  cardVerified: {
    borderWidth: 1.5,
    borderColor: '#60A5FA',
    backgroundColor: '#F8FAFC',
  },
  cardFeatured: {
    borderWidth: 2,
    borderColor: '#F59E0B',
    backgroundColor: '#FFFDF5',
  },
  compactBizLeft: {
    width: 110,
    height: 110,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  compactBizImg: { width: '100%', height: '100%' },
  compactBizFallback: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  proInitialText: { fontSize: 36, fontWeight: '900' },
  featuredBadgePill: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: '#FEF3C7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  featuredBadgePillText: { fontSize: 9, fontWeight: '900', color: '#92400E', letterSpacing: 0.4 },
  verifiedBadgePill: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderWidth: 1,
    borderColor: '#60A5FA',
  },
  verifiedBadgePillText: { fontSize: 9, fontWeight: '900', color: '#1D4ED8', letterSpacing: 0.4 },
  compactBizRight: { flex: 1, minWidth: 0, marginLeft: 12, justifyContent: 'center' },
  compactBizTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', flexShrink: 1 },
  compactCatPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 1,
  },
  compactCatText: { fontSize: 10.5, fontWeight: '700' },
  compactRatingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 0 },
  compactRatingScore: { fontSize: 11.5, fontWeight: '800', color: '#92400E' },
  compactBizAddress: { fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 16 },
  compactActionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 9 },
  compactCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  compactCallBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 11.5 },
  compactWaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  compactWaBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 11.5 },
  compactViewBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6.5,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginLeft: 'auto',
  },
  compactViewBtnText: { color: '#475569', fontWeight: '700', fontSize: 11 },
  bizCard: {
    backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 14,
    overflow: 'hidden', borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  bizImage: { width: '100%', height: 160 },
  bizContent: { padding: 14 },
  bizTitle: { fontSize: 17, fontWeight: '800', color: '#111827', flex: 1 },
  featuredBadge: {
    backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, borderWidth: 1, borderColor: '#FDE68A',
  },
  featuredText: { fontSize: 9, fontWeight: '900', color: '#B45309', letterSpacing: 0.5 },
  bizAddress: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  bizMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  ratingPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#FFFBEB', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 8, borderWidth: 1, borderColor: '#FEF3C7',
  },
  ratingText: { fontSize: 12, fontWeight: '800', color: '#B45309' },
  bizTiming: { fontSize: 11, color: '#4B5563', flex: 1 },
  bizActionsRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12,
    borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10,
  },
  actionBtnCall: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10,
  },
  actionBtnTextCall: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  actionBtnWa: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#16A34A', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10,
  },
  actionBtnTextWa: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  actionBtnDetails: { marginLeft: 'auto', paddingHorizontal: 10, paddingVertical: 8 },
  actionBtnTextDetails: { color: '#2563EB', fontWeight: '800', fontSize: 13 },
  proCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14,
    marginBottom: 12, borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  proHeader: { flexDirection: 'row', alignItems: 'center' },
  proAvatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#EFF6FF',
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#DBEAFE',
  },
  proAvatarText: { fontSize: 20, fontWeight: '900', color: '#2563EB' },
  proName: { fontSize: 16, fontWeight: '800', color: '#111827' },
  proCategory: { fontSize: 13, fontWeight: '700', color: '#2563EB', marginTop: 1 },
  proExp: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  serviceAreasWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, marginTop: 10,
  },
  serviceAreasText: { fontSize: 11, color: '#1E40AF', fontWeight: '600', flex: 1 },
  proActionsRow: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, marginTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10,
  },
  proChargeText: { fontSize: 12, color: '#6B7280' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', marginTop: 60, opacity: 0.5 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#374151', marginTop: 10 },
  emptySub: { fontSize: 13, color: '#6B7280', marginTop: 4, textAlign: 'center' },
});
