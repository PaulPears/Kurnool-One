import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Share,
  Modal,
  ScrollView,
  TextInput,
  Alert,
  RefreshControl,
  BackHandler,
  Linking,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { auth } from '../config/firebase';
import { fetchNews, submitNewsStory, uploadNewsImage, NewsItem } from '../services/directoryService';
import { pickImageWithFreeStyleCrop } from '../utils/imageUploadHelper';
import { showInterstitialAd } from '../services/adService';
import { ReportModal } from '../components/ReportModal';

const extractYouTubeId = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
};

function NewsVideoPlayer({
  videoUrl,
  aspectRatio,
}: {
  videoUrl: string;
  aspectRatio?: '9:16' | '16:9' | '1:1';
}) {
  const player = useVideoPlayer(videoUrl, (p) => {
    p.loop = false;
  });
  useEffect(() => {
    return () => {
      try {
        player.pause();
      } catch {}
    };
  }, [player]);
  const isReel = aspectRatio === '9:16';
  const isSquare = aspectRatio === '1:1';
  return (
    <View
      style={{
        width: '100%',
        height: isReel ? 440 : isSquare ? 320 : 220,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#000000',
        marginBottom: 14,
      }}
    >
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        nativeControls
        allowsFullscreen
      />
    </View>
  );
}

export default function NewsScreen({ navigation }: any) {
  const { language } = useLanguage();
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [fullScreenNewsImage, setFullScreenNewsImage] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; title: string } | null>(null);

  // Citizen Reporter Modal State
  const [submitModalVisible, setSubmitModalVisible] = useState(false);
  const [headline, setHeadline] = useState('');
  const [category, setCategory] = useState('Civic');
  const [area, setArea] = useState('');
  const [content, setContent] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [localImageUri, setLocalImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePickNewsImage = async () => {
    const res = await pickImageWithFreeStyleCrop({
      title: language === 'en' ? 'News Photo' : 'వార్తా ఫోటో',
      message: language === 'en'
        ? 'Capture or select photo for this story (free-style crop enabled):'
        : 'ఫోటోను ఎంచుకుని మీకు కావలసిన విధంగా క్రాప్ చేయండి:',
    });
    if (res?.uri) {
      setLocalImageUri(res.uri);
    }
  };

  const handleSubmitNews = async () => {
    if (submitting) return;
    if (!auth.currentUser) {
      Alert.alert(
        language === 'en' ? 'Sign In Required' : 'సైన్ ఇన్ అవసరం',
        language === 'en' ? 'Please sign in to submit a city update.' : 'సిటీ అప్‌డేట్ పంపడానికి దయచేసి సైన్ ఇన్ చేయండి.',
        [
          { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
          { text: language === 'en' ? 'Sign In' : 'సైన్ ఇన్', onPress: () => { setSubmitModalVisible(false); navigation.navigate('MobileFirebaseLogin'); } },
        ]
      );
      return;
    }
    if (!headline.trim() || !content.trim() || !reporterName.trim() || !reporterPhone.trim()) {
      Alert.alert(
        language === 'en' ? 'Missing Details' : 'వివరాలు అసంపూర్ణం',
        language === 'en' ? 'Please fill in title, details, your name, and phone number.' : 'దయచేసి శీర్షిక, వివరాలు, మీ పేరు మరియు ఫోన్ నంబర్‌ను నమోదు చేయండి.'
      );
      return;
    }
    const cleanReporterPhone = reporterPhone.replace(/\D/g, '').slice(-10);
    if (cleanReporterPhone.length !== 10) {
      Alert.alert(
        language === 'en' ? 'Invalid Phone Number' : 'చెల్లని ఫోన్ నంబర్',
        language === 'en' ? 'Please enter a valid 10-digit mobile number.' : 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let finalImageUrl = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800';
      if (localImageUri) {
        try {
          finalImageUrl = await uploadNewsImage(localImageUri);
        } catch (uploadErr) {
          console.warn('Update photo upload non-fatal error:', uploadErr);
        }
      }

      await submitNewsStory({
        title_en: headline.trim().slice(0, 140),
        title_te: headline.trim().slice(0, 140),
        category,
        area: (area.trim() || 'Kurnool City').slice(0, 80),
        content_en: content.trim().slice(0, 2000),
        content_te: content.trim().slice(0, 2000),
        source: `${reporterName.trim().slice(0, 60)} (Community Contributor)`,
        authorName: reporterName.trim().slice(0, 60),
        authorPhone: cleanReporterPhone,
        imageUrl: finalImageUrl,
        publishedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'pending_approval',
      });

      showInterstitialAd(() => {
        Alert.alert(
          language === 'en' ? 'Update Submitted ✅' : 'అప్‌డేట్ సమర్పించబడింది ✅',
          language === 'en'
            ? 'Thank you! Your city update has been sent to our moderation team for review and will go live once approved.'
            : 'ధన్యవాదాలు! మీ నగర అప్‌డేట్ పరిశీలన కోసం పంపబడింది. ఆమోదం పొందిన తర్వాత లైవ్ చేయబడుతుంది.'
        );
      });

      setSubmitModalVisible(false);
      setHeadline('');
      setContent('');
      setArea('');
      setReporterName('');
      setReporterPhone('');
      setLocalImageUri(null);
    } catch (err) {
      console.error(err);
      Alert.alert(
        language === 'en' ? 'Error' : 'లోపం',
        language === 'en' ? 'Failed to submit city update. Please try again.' : 'అప్‌డేట్ సమర్పణ విఫలమైంది.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNews();
  }, []);

  const handleGoBack = () => {
    if (fullScreenNewsImage) {
      setFullScreenNewsImage(null);
      return;
    }
    if (selectedArticle) {
      setSelectedArticle(null);
      return;
    }
    if (submitModalVisible) {
      setSubmitModalVisible(false);
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'Home' });
    }
  };

  useFocusEffect(
    useCallback(() => {
      // Close News modals on hardware back, otherwise allow native stack back navigation
      const backAction = () => {
        if (fullScreenNewsImage) {
          setFullScreenNewsImage(null);
          return true;
        }
        if (selectedArticle) {
          setSelectedArticle(null);
          return true;
        }
        if (submitModalVisible) {
          setSubmitModalVisible(false);
          return true;
        }
        return false; // Let React Navigation native stack handle back cleanly!
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }, [fullScreenNewsImage, selectedArticle, submitModalVisible, navigation])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNews();
    setRefreshing(false);
  };

  const loadNews = async () => {
    setLoading(true);
    try {
      const data = await fetchNews();
      setNewsList(data);
    } catch (e) {
      console.error('loadNews error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (article: NewsItem) => {
    try {
      const title = language === 'en' ? article.title_en : (article.title_te || article.title_en);
      const content = language === 'en' ? article.content_en : (article.content_te || article.content_en);
      const snippet = content ? (content.length > 180 ? `${content.substring(0, 180)}...` : content) : '';
      const appUrl = 'https://play.google.com/store/apps/details?id=com.kurnoolone';
      await Share.share({
        message: `📰 *${title}*\n\n${snippet}\n\n👉 Download Kurnool One App for local updates:\n${appUrl}`,
      });
    } catch {}
  };

  const renderNewsItem = ({ item }: { item: NewsItem }) => {
    const title = language === 'en' ? item.title_en : (item.title_te || item.title_en);
    const content = language === 'en' ? item.content_en : (item.content_te || item.content_en);
    const hasVideo = item.mediaType === 'video' || Boolean(item.videoUrl || item.youtubeUrl);
    const ytId = extractYouTubeId(item.youtubeUrl);
    const posterUri = item.videoThumbnailUrl || item.imageUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : undefined);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setSelectedArticle(item)}
        style={styles.card}
      >
        <View style={{ position: 'relative' }}>
          {posterUri ? (
            <Image source={{ uri: posterUri }} style={styles.cardImage} resizeMode="cover" />
          ) : (
            <View style={[styles.cardImage, styles.placeholderImage, hasVideo && { backgroundColor: '#0F172A' }]}>
              <Ionicons name={hasVideo ? 'videocam' : 'newspaper-outline'} size={36} color={hasVideo ? '#FFFFFF' : '#2563EB'} />
            </View>
          )}
          {hasVideo && (
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0,0,0,0.28)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="play" size={22} color="#1D4ED8" style={{ marginLeft: 3 }} />
              </View>
              <View style={{ position: 'absolute', bottom: 8, right: 10, backgroundColor: 'rgba(15,23,42,0.85)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                  {item.videoAspectRatio === '9:16' ? 'REEL VIDEO' : 'VIDEO'}
                </Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{item.category || 'Local'}</Text>
            </View>
            <Text style={styles.dateText}>{item.publishedAt || item.dateStr || 'Recent'}</Text>
          </View>

          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.snippet} numberOfLines={1}>{content}</Text>

          <View style={styles.cardFooter}>
            {item.source ? (
              <Text style={styles.sourceText} numberOfLines={1}>
                Source: {item.source}
              </Text>
            ) : <View />}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setReportTarget({ id: item.id, title })}
                style={styles.shareBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="flag-outline" size={15} color="#DC2626" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleShare(item)}
                style={styles.shareBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="share-social-outline" size={16} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.headerTitle}>
            {language === 'en' ? 'Kurnool City Updates' : 'కర్నూలు నగర విశేషాలు'}
          </Text>
          <Text style={styles.headerSub}>
            {language === 'en' ? 'Curated Local Updates & Announcements' : 'స్థానిక విశేషాలు మరియు ప్రకటనలు'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setSubmitModalVisible(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: '#2563EB',
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 20,
          }}
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
            {language === 'en' ? 'Post' : 'పోస్ట్'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={newsList}
          keyExtractor={(item) => item.id}
          renderItem={renderNewsItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563EB']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="newspaper-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>
                {language === 'en' ? 'No News Articles Yet' : 'వార్తలు ఇంకా అందుబాటులో లేవు'}
              </Text>
              <Text style={styles.emptySub}>
                {language === 'en'
                  ? 'Check back soon for the latest happenings across Kurnool.'
                  : 'తాజా నగర అప్‌డేట్స్ కోసం వేచి ఉండండి.'}
              </Text>
            </View>
          }
        />
      )}

      {/* Sticky Bottom Community Disclaimer Banner */}
      <View style={styles.stickyDisclaimerWrap}>
        <Ionicons name="shield-checkmark-outline" size={14} color="#64748B" style={{ marginTop: 1 }} />
        <Text style={styles.stickyDisclaimerText}>
          {language === 'en'
            ? 'Independent community city updates & local notices. Kurnool One is not affiliated with any government agency.'
            : 'స్వతంత్ర స్థానిక అప్‌డేట్ల వేదిక. కర్నూలు వన్ ఏ ప్రభుత్వ సంస్థతో సంబంధం కలిగి లేదు.'}
        </Text>
      </View>

      {/* Article Detail Modal */}
      <Modal
        visible={!!selectedArticle && !fullScreenNewsImage}
        animationType="slide"
        onRequestClose={() => setSelectedArticle(null)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setSelectedArticle(null)} style={styles.backBtn}>
              <Ionicons name="close" size={26} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>City Update</Text>
            {selectedArticle && (
              <TouchableOpacity onPress={() => handleShare(selectedArticle)} style={styles.backBtn}>
                <Ionicons name="share-social-outline" size={22} color="#111827" />
              </TouchableOpacity>
            )}
          </View>

          {selectedArticle && (
            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              {selectedArticle.videoUrl ? (
                <NewsVideoPlayer
                  key={selectedArticle.id}
                  videoUrl={selectedArticle.videoUrl}
                  aspectRatio={selectedArticle.videoAspectRatio}
                />
              ) : selectedArticle.youtubeUrl ? (() => {
                const ytId = extractYouTubeId(selectedArticle.youtubeUrl);
                const ytThumb = selectedArticle.videoThumbnailUrl || selectedArticle.imageUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : undefined);
                const safeYtUrl = /^https?:\/\//i.test(selectedArticle.youtubeUrl) ? selectedArticle.youtubeUrl : `https://${selectedArticle.youtubeUrl}`;
                return (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => Linking.openURL(safeYtUrl).catch(() => {})}
                  style={{ position: 'relative', marginBottom: 14, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0F172A' }}
                >
                  {ytThumb ? (
                    <Image
                      source={{ uri: ytThumb }}
                      style={styles.modalImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.modalImage, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' }]}>
                      <Ionicons name="logo-youtube" size={52} color="#EF4444" />
                    </View>
                  )}
                  <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: '#DC2626', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="play" size={14} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>Watch Video on YouTube ↗</Text>
                  </View>
                </TouchableOpacity>
                );
              })() : selectedArticle.imageUrl ? (
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => setFullScreenNewsImage(selectedArticle.imageUrl!)}
                  style={{ position: 'relative' }}
                >
                  <Image
                    source={{ uri: selectedArticle.imageUrl }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                  <View style={styles.zoomHintBadge}>
                    <Ionicons name="expand" size={12} color="#FFFFFF" />
                    <Text style={styles.zoomHintText}>Tap to view full screen</Text>
                  </View>
                </TouchableOpacity>
              ) : null}

              <View style={styles.modalMetaRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{selectedArticle.category}</Text>
                </View>
                <Text style={styles.dateText}>{selectedArticle.publishedAt || selectedArticle.dateStr || 'Recent'}</Text>
              </View>

              <Text style={styles.modalArticleTitle}>
                {language === 'en' ? selectedArticle.title_en : (selectedArticle.title_te || selectedArticle.title_en)}
              </Text>

              {selectedArticle.source ? (
                <Text style={styles.modalSourceText}>
                  Source Attribution: {selectedArticle.source}
                </Text>
              ) : null}

              <Text style={styles.modalArticleBody}>
                {language === 'en' ? selectedArticle.content_en : (selectedArticle.content_te || selectedArticle.content_en)}
              </Text>

              <View style={styles.disclaimerBox}>
                <Ionicons name="shield-checkmark-outline" size={16} color="#64748B" style={{ marginTop: 2 }} />
                <Text style={styles.disclaimerText}>
                  Kurnool One independently aggregates community announcements. Information is subject to updates by reporting sources.
                </Text>
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Submit News Story Modal (Citizen Journalism) */}
      <Modal
        visible={submitModalVisible}
        animationType="slide"
        onRequestClose={() => setSubmitModalVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setSubmitModalVisible(false)} style={styles.backBtn}>
              <Ionicons name="close" size={26} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>
              {language === 'en' ? 'Share Local City Update' : 'నగర అప్‌డేట్ సమర్పించండి'}
            </Text>
            <View style={{ width: 26 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
            <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 16 }}>
              {language === 'en'
                ? 'Share local civic notices, traffic alerts, and community events in Kurnool. Submissions go live after moderation.'
                : 'కర్నూలు స్థానిక అప్‌డేట్లు, ట్రాఫిక్ అలర్ట్లు మరియు కార్యక్రమాలను షేర్ చేయండి. పరిశీలన అనంతరం లైవ్ చేయబడుతుంది.'}
            </Text>

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>
              {language === 'en' ? 'Update Title *' : 'శీర్షిక *'}
            </Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 12, backgroundColor: '#F8FAFC' }}
              placeholder={language === 'en' ? 'e.g. New traffic diversion at Bellary Chowrasta' : 'ఉదా: బళ్లారి చౌరస్తా వద్ద ట్రాఫిక్ మళ్లింపు'}
              value={headline}
              onChangeText={setHeadline}
              maxLength={140}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
              {language === 'en' ? 'Category' : 'విభాగం'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {['Civic', 'Development', 'Traffic', 'Culture & Tourism', 'Energy', 'General'].map((catOpt) => {
                const active = category === catOpt;
                return (
                  <TouchableOpacity
                    key={catOpt}
                    onPress={() => setCategory(catOpt)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 16,
                      backgroundColor: active ? '#2563EB' : '#F1F5F9',
                      borderWidth: 1,
                      borderColor: active ? '#2563EB' : '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#475569' }}>
                      {catOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>
              {language === 'en' ? 'Area in Kurnool *' : 'ప్రాంతం *'}
            </Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 12, backgroundColor: '#F8FAFC' }}
              placeholder={language === 'en' ? 'e.g. Raj Vihar / C-Camp / Old City' : 'ఉదా: రాజ్ విహార్ / బి క్యాంప్'}
              value={area}
              onChangeText={setArea}
              maxLength={80}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>
              {language === 'en' ? 'Update Details *' : 'వివరాలు *'}
            </Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 13, height: 110, textAlignVertical: 'top', marginBottom: 12, backgroundColor: '#F8FAFC' }}
              placeholder={language === 'en' ? 'Provide clear factual details...' : 'పూర్తి వాస్తవ సమాచారాన్ని నమోదు చేయండి...'}
              value={content}
              onChangeText={setContent}
              maxLength={2000}
              multiline
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>
              {language === 'en' ? 'Your Name *' : 'మీ పేరు *'}
            </Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 12, backgroundColor: '#F8FAFC' }}
              placeholder="e.g. S. Srinivas"
              value={reporterName}
              onChangeText={setReporterName}
              maxLength={60}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>
              {language === 'en' ? 'Contact Phone *' : 'సంప్రదించాల్సిన ఫోన్ నంబర్ *'}
            </Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 12, backgroundColor: '#F8FAFC' }}
              placeholder="98480XXXXX"
              keyboardType="phone-pad"
              value={reporterPhone}
              onChangeText={setReporterPhone}
              maxLength={14}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
              {language === 'en' ? 'Story Photo (Optional - Free-Style Crop)' : 'వార్తా ఫోటో (ఐచ్ఛికం - క్రాపింగ్ సౌలభ్యం)'}
            </Text>
            {localImageUri ? (
              <View style={{ marginBottom: 16 }}>
                <Image
                  source={{ uri: localImageUri }}
                  style={{ width: '100%', height: 160, borderRadius: 12, backgroundColor: '#E2E8F0' }}
                  resizeMode="cover"
                />
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={handlePickNewsImage}
                    style={{ flex: 1, backgroundColor: '#EFF6FF', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB' }}>
                      {language === 'en' ? 'Change Photo' : 'ఫోటో మార్చండి'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setLocalImageUri(null)}
                    style={{ flex: 1, backgroundColor: '#FEF2F2', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#DC2626' }}>
                      {language === 'en' ? 'Remove' : 'తొలగించు'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={handlePickNewsImage}
                style={{
                  borderWidth: 1.5,
                  borderColor: '#BFDBFE',
                  borderStyle: 'dashed',
                  borderRadius: 12,
                  paddingVertical: 18,
                  alignItems: 'center',
                  backgroundColor: '#F8FAFC',
                  marginBottom: 16,
                  gap: 6,
                }}
              >
                <Ionicons name="camera-outline" size={24} color="#2563EB" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#2563EB' }}>
                  {language === 'en' ? '📷 Add Photo (Camera or Gallery)' : '📷 ఫోటో జోడించండి (కెమెరా / గ్యాలరీ)'}
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  {language === 'en' ? 'Free-style drag and crop supported' : 'మీకు నచ్చినట్లు క్రాప్ చేయవచ్చు'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleSubmitNews}
              disabled={submitting}
              style={{
                backgroundColor: '#2563EB',
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
                opacity: submitting ? 0.6 : 1,
              }}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
                  {language === 'en' ? 'Submit Story for Verification' : 'వార్తను సమర్పించండి'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Full Screen Image Modal */}
      <Modal
        visible={!!fullScreenNewsImage}
        transparent={true}
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setFullScreenNewsImage(null)}
      >
        <SafeAreaView style={styles.fullScreenOverlay}>
          <TouchableOpacity
            style={styles.fullScreenCloseBtn}
            onPress={() => setFullScreenNewsImage(null)}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          {fullScreenNewsImage && (
            <Image
              source={{ uri: fullScreenNewsImage }}
              style={styles.fullScreenImg}
              resizeMode="contain"
            />
          )}
        </SafeAreaView>
      </Modal>

      <ReportModal
        visible={!!reportTarget}
        onClose={() => setReportTarget(null)}
        targetId={reportTarget?.id || ''}
        targetTitle={reportTarget?.title || ''}
        reportType="news"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
  headerSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },
  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 12, paddingBottom: 80 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardImage: { width: '100%', height: 110 },
  placeholderImage: {
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { padding: 10 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  categoryBadgeText: { fontSize: 9, fontWeight: '800', color: '#2563EB' },
  dateText: { fontSize: 10, color: '#9CA3AF' },
  title: { fontSize: 13, fontWeight: '800', color: '#111827', lineHeight: 18 },
  snippet: { fontSize: 11, color: '#4B5563', lineHeight: 15, marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  sourceText: { fontSize: 11, color: '#6B7280', flex: 1, fontStyle: 'italic' },
  shareBtn: { padding: 4 },
  emptyWrap: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#374151', marginTop: 12 },
  emptySub: { fontSize: 12, color: '#9CA3AF', textAlign: 'center', marginTop: 4 },
  stickyDisclaimerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  stickyDisclaimerText: {
    flex: 1,
    fontSize: 10,
    color: '#64748B',
    lineHeight: 14,
    fontWeight: '500',
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  disclaimerText: { flex: 1, fontSize: 11, color: '#64748B', lineHeight: 16 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalHeaderTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
  modalContent: { padding: 16, paddingBottom: 60 },
  modalImage: { width: '100%', height: 210, borderRadius: 14, marginBottom: 14 },
  modalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalArticleTitle: { fontSize: 20, fontWeight: '900', color: '#111827', lineHeight: 28 },
  modalSourceText: { fontSize: 12, color: '#6B7280', marginTop: 6, marginBottom: 14, fontStyle: 'italic' },
  modalArticleBody: { fontSize: 14, color: '#374151', lineHeight: 22, marginBottom: 20 },
  zoomHintBadge: {
    position: 'absolute',
    bottom: 22,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  zoomHintText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenCloseBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  fullScreenImg: {
    width: '100%',
    height: '80%',
  },
});
