import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  StyleSheet,
  StatusBar,
  Image,
  BackHandler,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as Application from 'expo-application';
import { auth } from '../config/firebase';
import { useLanguage } from '../context/LanguageContext';
import { deleteUserAccount } from '../services/firestoreService';
import {
  fetchBusinesses,
  fetchProfessionals,
  fetchOffers,
  fetchNews,
  fetchMarketplaceItems,
  invalidateDirectoryCache,
} from '../services/directoryService';

export default function SettingsScreen({ navigation }: any) {
  const { language, toggleLanguage } = useLanguage();
  const [syncing, setSyncing] = useState(false);

  const handleGoBack = () => {
    if (navigation?.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'Home' });
    }
  };

  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        if (navigation?.canGoBack && navigation.canGoBack()) {
          navigation.goBack();
          return true;
        }
        navigation.navigate('Main', { screen: 'Home' });
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => sub.remove();
    }, [navigation])
  );

  const handleLogout = () => {
    Alert.alert(
      language === 'en' ? 'Sign Out' : 'లాగ్ అవుట్',
      language === 'en'
        ? 'Are you sure you want to sign out of Kurnool One?'
        : 'మీరు కర్నూలు వన్ నుండి లాగ్ అవుట్ అవ్వాలనుకుంటున్నారా?',
      [
        { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
        {
          text: language === 'en' ? 'Sign Out' : 'లాగ్ అవుట్',
          style: 'destructive',
          onPress: async () => {
            try {
              await auth.signOut();
              try { await GoogleSignin.signOut(); } catch {}
              await AsyncStorage.multiRemove(['user', 'token', 'auth_role', '@kurnool_lead_user']);
              navigation.reset({
                index: 0,
                routes: [{ name: 'MobileFirebaseLogin' }],
              });
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  const handleClearCache = async () => {
    Alert.alert(
      language === 'en' ? 'Clear Cache & Re-sync Data?' : 'కాష్ తొలగించి డేటా రీ-సింక్ చేయాలా?',
      language === 'en'
        ? 'This will purge all local directory caches, download fresh listings directly from the cloud, and keep your login session active. Do you wish to proceed?'
        : 'ఇది తాజా సమాచారాన్ని క్లౌడ్ నుండి రీలోడ్ చేస్తుంది మరియు మీ లాగిన్ అలాగే ఉంటుంది. కొనసాగించాలా?',
      [
        { text: language === 'en' ? 'Cancel' : 'వద్దు', style: 'cancel' },
        {
          text: language === 'en' ? 'Clear & Re-sync' : 'క్లియర్ & రీ-సింక్',
          onPress: async () => {
            setSyncing(true);
            try {
              // Clear cache keys while preserving login & language
              const keys = await AsyncStorage.getAllKeys();
              const cacheKeys = keys.filter(
                k => k !== 'user' && k !== 'user_language' && k !== 'app_language' && !k.startsWith('@firebase') && !k.startsWith('auth')
              );
              if (cacheKeys.length > 0) {
                await AsyncStorage.multiRemove(cacheKeys);
              }

              // Purge in-memory directory cache and actively re-sync all live Firestore collections
              invalidateDirectoryCache();
              await Promise.allSettled([
                fetchBusinesses('all', '', true),
                fetchProfessionals('all', '', true),
                fetchOffers(true),
                fetchMarketplaceItems(true),
                fetchNews(),
              ]);

              Alert.alert(
                language === 'en' ? 'Data Synchronized ✅' : 'సమకాలీకరణ పూర్తయింది ✅',
                language === 'en'
                  ? 'All local caches have been cleared and latest city listings successfully updated.'
                  : 'కాష్ క్లియర్ చేయబడింది మరియు తాజా సమాచారం సమకాలీకరించబడింది.'
              );
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Could not clear cache.');
            } finally {
              setSyncing(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      language === 'en' ? '⚠️ Delete Account & Erase Data' : '⚠️ ఖాతా మరియు డేటా తొలగింపు',
      language === 'en'
        ? 'This will permanently erase your profile, business/professional listings, Local Market listings, To-Let posts, and all personal data in compliance with the DPDP Act 2023 and Google Play Store policies. This action CANNOT be undone. Are you sure?'
        : 'ఇది మీ ప్రొఫైల్, వ్యాపార/వృత్తి లిస్టింగులు, లోకల్ మార్కెట్ పోస్ట్‌లు, టూ-లెట్ పోస్ట్‌లు మరియు మొత్తం డేటాను శాశ్వతంగా తొలగిస్తుంది. ఈ చర్యను రద్దు చేయలేము. మీరు ఖచ్చితంగా కొనసాగించాలనుకుంటున్నారా?',
      [
        { text: language === 'en' ? 'Cancel' : 'రద్దు', style: 'cancel' },
        {
          text: language === 'en' ? 'Erase All Data' : 'మొత్తం డేటాను తొలగించండి',
          style: 'destructive',
          onPress: async () => {
            try {
              const currentUid = auth.currentUser?.uid;
              if (!currentUid) {
                Alert.alert(
                  language === 'en' ? 'Sign In Required' : 'లాగిన్ అవసరం',
                  language === 'en'
                    ? 'Your session has expired. Please sign in again to delete your account immediately, or submit a request at kurnoolone.com/delete-account.'
                    : 'మీ సెషన్ గడువు ముగిసింది. దయచేసి మళ్ళీ లాగిన్ అయి ఖాతాను తొలగించండి లేదా kurnoolone.com/delete-account లో అభ్యర్థించండి.'
                );
                return;
              }
              await deleteUserAccount(currentUid);
              await auth.signOut();
              await AsyncStorage.clear();
              Alert.alert(
                language === 'en' ? 'Account Deleted' : 'ఖాతా తొలగించబడింది',
                language === 'en'
                  ? 'Your account and personal data have been completely erased.'
                  : 'మీ ఖాతా మరియు డేటా పూర్తిగా తొలగించబడ్డాయి.'
              );
              navigation.reset({
                index: 0,
                routes: [{ name: 'MobileFirebaseLogin' }],
              });
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Could not complete deletion.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleGoBack}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {language === 'en' ? 'Settings & Preferences' : 'సెట్టింగ్‌లు & ప్రాధాన్యతలు'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* App Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>
            {language === 'en' ? 'App Experience' : 'యాప్ అనుభవం'}
          </Text>

          {/* Language Switcher */}
          <View style={styles.settingCard}>
            <View style={[styles.cardIconBox, { backgroundColor: '#F0FDF4' }]}>
              <Ionicons name="language" size={22} color="#16A34A" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Language / భాష</Text>
              <Text style={styles.cardSubtitle}>
                {language === 'en' ? 'Currently: English' : 'ప్రస్తుతం: తెలుగు'}
              </Text>
            </View>
            <TouchableOpacity style={styles.langToggleBtn} onPress={toggleLanguage}>
              <Text style={styles.langToggleText}>
                {language === 'en' ? 'తెలుగులోకి మార్చు' : 'Switch to English'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Cache Management */}
          <TouchableOpacity style={styles.settingCard} onPress={handleClearCache}>
            <View style={[styles.cardIconBox, { backgroundColor: '#F0F9FF' }]}>
              <Ionicons name="refresh-circle-outline" size={22} color="#0284C7" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{language === 'en' ? 'Clear Cache & Re-sync Data' : 'కాష్ క్లియర్ & డేటా రీ-సింక్'}</Text>
              <Text style={styles.cardSubtitle}>
                {language === 'en' ? 'Purge cached listings, images & reload fresh city data' : 'తాజా నగర సమాచారం కోసం కాష్ తొలగించండి'}
              </Text>
            </View>
            {syncing ? (
              <ActivityIndicator size="small" color="#0284C7" />
            ) : (
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            )}
          </TouchableOpacity>
        </View>

        {/* Legal & Privacy Section (DPDP Act 2023 Compliant) */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>
            {language === 'en' ? 'Legal & Privacy (DPDP Act 2023)' : 'చట్టపరమైన & గోప్యతా విధానం'}
          </Text>

          <TouchableOpacity
            style={styles.settingCard}
            onPress={() => navigation.navigate('Terms')}
          >
            <View style={[styles.cardIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="document-text-outline" size={22} color="#2563EB" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{language === 'en' ? 'Terms & Conditions' : 'నిబంధనలు & షరతులు'}</Text>
              <Text style={styles.cardSubtitle}>{language === 'en' ? 'In-App User Agreement' : 'యూజర్ అగ్రిమెంట్'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingCard}
            onPress={() => navigation.navigate('PrivacyPolicy')}
          >
            <View style={[styles.cardIconBox, { backgroundColor: '#F0FDF4' }]}>
              <Ionicons name="shield-checkmark-outline" size={22} color="#16A34A" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{language === 'en' ? 'Privacy Policy & Data Security' : 'గోప్యతా విధానం & డేటా రక్షణ'}</Text>
              <Text style={styles.cardSubtitle}>{language === 'en' ? 'DPDP Act 2023 & Play Store Compliant' : 'డిజిటల్ డేటా రక్షణ చట్టం 2023'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingCard}
            onPress={() => navigation.navigate('Disclaimer')}
          >
            <View style={[styles.cardIconBox, { backgroundColor: '#FFFBEB' }]}>
              <Ionicons name="warning-outline" size={22} color="#D97706" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{language === 'en' ? 'Legal Disclaimers' : 'చట్టపరమైన నిరాకరణలు'}</Text>
              <Text style={styles.cardSubtitle}>{language === 'en' ? 'Non-Affiliation, Directory & Local Market Disclaimers' : 'ప్రభుత్వేతర, డైరెక్టరీ & లోకల్ మార్కెట్ నిరాకరణలు'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>

          {/* Delete Account */}
          <TouchableOpacity style={styles.settingCard} onPress={handleDeleteAccount}>
            <View style={[styles.cardIconBox, { backgroundColor: '#FEF2F2' }]}>
              <Ionicons name="trash-outline" size={22} color="#DC2626" />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: '#DC2626' }]}>
                {language === 'en' ? 'Delete Account & Erase All Data' : 'ఖాతా & డేటా తొలగించండి'}
              </Text>
              <Text style={styles.cardSubtitle}>
                {language === 'en' ? 'Permanent one-click data deletion' : 'శాశ్వతంగా ఖాతా మరియు డేటాను తొలగించండి'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutButtonText}>
            {language === 'en' ? 'Log Out from Kurnool One' : 'లాగ్ అవుట్'}
          </Text>
        </TouchableOpacity>

        {/* Build & App Version Footer */}
        <View style={styles.footerContainer}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.footerLogo}
            resizeMode="contain"
          />
          <Text style={styles.footerAppName}>KURNOOL ONE • కర్నూలు వన్</Text>
          <Text style={styles.footerVersion}>
            Version {Application.nativeApplicationVersion || '1.0.13'} (Build {Application.nativeBuildVersion || '14'})
          </Text>
          <Text style={styles.footerSub}>Proudly Made for the Citizens of Historic Kurnool</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
    marginLeft: 4,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  cardIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  langToggleBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  langToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
    marginBottom: 28,
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#DC2626',
  },
  footerContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  footerLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    marginBottom: 8,
  },
  footerAppName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  footerVersion: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  footerSub: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
});
