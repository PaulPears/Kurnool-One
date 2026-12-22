import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORT_CONTACT } from '../config/contact';

export default function PrivacyPolicyScreen({ navigation }: any) {
  const { language } = useLanguage();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main', { screen: 'Home' }))}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {language === 'en' ? 'Privacy Policy' : 'గోప్యతా విధానం'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.tagBadge}>
          <Ionicons name="shield-checkmark" size={14} color="#16A34A" />
          <Text style={styles.tagText}>
            {language === 'en' ? 'DPDP Act 2023 & Google Play Compliant' : 'డిజిటల్ డేటా రక్షణ చట్టం 2023'}
          </Text>
        </View>

        <Text style={styles.mainTitle}>
          {language === 'en' ? 'Privacy Policy' : 'గోప్యతా విధానం'}
        </Text>
        <Text style={styles.lastUpdated}>
          {language === 'en'
            ? 'Last Updated: December 2026 • Operated by Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005'
            : 'చివరిగా నవీకరించబడింది: డిసెంబర్ 2026 • Virtual Net Hub (M Paul Pears)'}
        </Text>

        {/* Government Non-Affiliation Banner */}
        <View style={styles.disclaimerBox}>
          <Ionicons name="information-circle" size={18} color="#92400E" style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.disclaimerTitle}>
              {language === 'en' ? 'Civic Non-Affiliation Notice' : 'ప్రభుత్వేతర స్వతంత్ర ప్రకటన'}
            </Text>
            <Text style={styles.disclaimerText}>
              {language === 'en'
                ? 'Kurnool One is an independent private digital city directory operated by Virtual Net Hub (Proprietor: M Paul Pears). It is NOT affiliated with, authorized by, endorsed by, or in any way officially connected with the Government of Andhra Pradesh, Kurnool Municipal Corporation (KMC), or the District Collectorate of Kurnool.'
                : 'కర్నూలు వన్ అనేది Virtual Net Hub (M Paul Pears) నిర్వహించే స్వతంత్ర ప్రైవేట్ డిజిటల్ సిటీ డైరెక్టరీ. ఇది ఆంధ్రప్రదేశ్ ప్రభుత్వం లేదా కర్నూలు మున్సిపల్ కార్పొరేషన్‌తో ఎటువంటి అధికారిక సంబంధం కలిగి లేదు.'}
            </Text>
          </View>
        </View>

        {/* Section 1: Information Collected */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '1. Information We Collect' : '1. మేము సేకరించే సమాచారం'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'We collect information strictly necessary to provide city directory services, merchant authentication, and customer connections:'
              : 'మేము డైరెక్టరీ సేవలు మరియు వ్యాపార ధృవీకరణకు అవసరమైన సమాచారాన్ని మాత్రమే సేకరిస్తాము:'}
          </Text>
          <View style={styles.bulletItem}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>
              <Text style={{ fontWeight: '700' }}>{language === 'en' ? 'Account & Contact Identity: ' : 'ఖాతా & సంప్రదింపు వివరాలు: '}</Text>
              {language === 'en'
                ? 'Google Sign-In profile (name, email, avatar) or Email/Password credentials, plus voluntarily entered contact phone numbers for business or professional listings.'
                : 'గూగుల్ సైన్-ఇన్ లేదా ఇమెయిల్ ఖాతా వివరాలు మరియు వ్యాపార/వృత్తి లిస్టింగ్‌ల కోసం స్వచ్ఛందంగా అందించిన ఫోన్ నంబర్లు.'}
            </Text>
          </View>
          <View style={styles.bulletItem}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>
              <Text style={{ fontWeight: '700' }}>{language === 'en' ? 'Listing Data: ' : 'లిస్టింగ్ వివరాలు: '}</Text>
              {language === 'en'
                ? 'Storefront names, categories, operational hours, addresses, storefront photos, and service rates voluntarily provided for public display.'
                : 'పౌరుల సమాచారం కోసం స్వచ్ఛందంగా అందించిన దుకాణం లేదా సర్వీస్ వివరాలు.'}
            </Text>
          </View>
          <View style={styles.bulletItem}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>
              <Text style={{ fontWeight: '700' }}>{language === 'en' ? 'App Permissions & Push Notifications: ' : 'యాప్ అనుమతులు & పుష్ నోటిఫికేషన్లు: '}</Text>
              {language === 'en'
                ? 'Optional Camera/Gallery (uploading listing & Local Market photos) and optional Push Notification token (Expo Push & Firebase Cloud Messaging for alerts). Kurnool One does NOT track background GPS location.'
                : 'ఫోటో అప్‌లోడ్ కోసం కెమెరా/గ్యాలరీ మరియు అలర్ట్‌ల కోసం పుష్ నోటిఫికేషన్ టోకెన్ మాత్రమే. కర్నూలు వన్ బ్యాక్‌గ్రౌండ్ GPS లొకేషన్‌ను ట్రాక్ చేయదు.'}
            </Text>
          </View>
        </View>
        <View style={[styles.section, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Ionicons name="lock-closed" size={16} color="#16A34A" />
            <Text style={[styles.sectionHeading, { color: '#166534', marginBottom: 0 }]}>
              {language === 'en' ? '2. Zero SMS Permission Policy' : '2. జీరో ఎస్ఎంఎస్ అనుమతి విధానం'}
            </Text>
          </View>
          <Text style={[styles.bodyText, { color: '#14532D' }]}>
            {language === 'en'
              ? 'In strict compliance with Google Play Developer Policies, Kurnool One DOES NOT request or declare dangerous SMS permissions (READ_SMS or RECEIVE_SMS). Account sign-in uses Google Sign-In and Firebase Authentication. We cannot read your private messages or inbox.'
              : 'కర్నూలు వన్ యాప్ ఎలాంటి వ్యక్తిగత SMS అనుమతులను కోరదు. ఇది గూగుల్ ప్లే స్టోర్ నియమాలకు పూర్తిగా కట్టుబడి ఉంది.'}
          </Text>
        </View>

        {/* Section 2B: Third-Party Service Providers */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '2B. Third-Party Services (Firebase, Push, AdMob, YouTube & Billing)' : '2B. థర్డ్-పార్టీ సేవలు (Firebase, AdMob, YouTube & బిల్లింగ్)'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? '• Google Firebase (Auth, Firestore, Storage): Securely hosts accounts, listings, and uploaded photos/videos over encrypted HTTPS.\n• Expo Push Service & Firebase Cloud Messaging: Delivers optional device push alerts using your push token.\n• Google AdMob (Android App): Displays ads using Android Advertising ID to keep the citizen directory free. You can limit ad personalization in Android Settings → Google → Ads.\n• YouTube (Google LLC): Optional embedded City Update videos open or play via YouTube under YouTube’s Terms and Privacy Policy.\n• Google Play Billing & Cashfree Payments: Optional Android in-app listing upgrades (when enabled) are processed via Google Play Billing; website listing plans are processed via RBI-regulated Cashfree Payments on KurnoolOne.com. Kurnool One stores only purchase/order IDs, active tier, and expiry metadata (never card numbers, CVV, or UPI PINs).'
              : 'కర్నూలు వన్ డేటా నిల్వ కోసం Google Firebase, నోటిఫికేషన్ల కోసం Expo/FCM, ప్రకటనల కోసం Google AdMob, వీడియోల కోసం YouTube మరియు ఐచ్ఛిక పెయిడ్ ప్లాన్‌ల కోసం Android లో Google Play Billing & వెబ్‌సైట్‌లో Cashfree సేవలను ఉపయోగిస్తుంది. మేము ఎప్పుడూ కార్డ్ నంబర్లు, CVV లేదా UPI పిన్‌లను నిల్వ చేయము.'}
          </Text>
        </View>

        {/* Section 3: Independent Directory Notice */}
        <View style={[styles.section, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '3. Independent Directory & Third-Party Listings' : '3. స్వతంత్ర డైరెక్టరీ గమనిక'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Kurnool One connects residents with independent local businesses, skilled professionals, and Local Market listings. Users are encouraged to independently verify merchant terms, service rates, and product conditions before transacting.'
              : 'కర్నూలు వన్ స్థానిక వ్యాపారులు మరియు నిపుణులతో పౌరులను అనుసంధానించే స్వతంత్ర డైరెక్టరీ. లావాదేవీలకు ముందు వివరాలను స్వయంగా తనిఖీ చేసుకోండి.'}
          </Text>
        </View>

        {/* Section 4: Data Retention & Account Deletion */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '4. Data Retention & Account Erasure' : '4. డేటా రక్షణ & ఖాతా తొలగింపు'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Under India’s DPDP Act 2023 (for users aged 18+), you have the right to access/correct data, withdraw consent, nominate a representative, and permanently erase your account. Statutory payment invoices are retained only as required by Indian tax law:'
              : 'భారత DPDP చట్టం 2023 ప్రకారం, మీ వ్యక్తిగత డేటాను సవరించుకునే, సమ్మతిని ఉపసంహరించుకునే మరియు ఎప్పుడైనా పూర్తిగా తొలగించుకునే హక్కు మీకు ఉంది:'}
          </Text>
          <View style={styles.bulletItem}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>
              {language === 'en'
                ? 'Inside App: Go to Profile → Settings → "Delete Account & Erase All Data" to immediately delete your account and all associated records.'
                : 'యాప్ లోపల: ప్రొఫైల్ → సెట్టింగ్స్ → "ఖాతా & డేటా తొలగించండి" ద్వారా మీ ఖాతాను తొలగించవచ్చు.'}
            </Text>
          </View>
          <View style={styles.bulletItem}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>
              {language === 'en'
                ? 'Web Portal: Request deletion anytime at kurnoolone.com/delete-account.'
                : 'వెబ్‌సైట్ ద్వారా: kurnoolone.com/delete-account ద్వారా తొలగింపు అభ్యర్థించవచ్చు.'}
            </Text>
          </View>
        </View>

        {/* Section 5: Grievance & Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '5. Grievance Officer & Contact' : '5. సంప్రదింపు వివరాలు'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'For privacy questions, data correction, or grievance escalation:'
              : 'గోప్యతా సమస్యలు లేదా ప్రశ్నల కోసం సంప్రదించండి:'}
          </Text>
          <Text style={[styles.bodyText, { marginTop: 6, fontWeight: '700', color: '#1E293B' }]}>
            M Paul Pears — Proprietor &amp; Resident Grievance Officer, Virtual Net Hub (Kurnool One)
          </Text>
          <Text style={styles.bodyText}>Udyam Reg: UDYAM-AP-07-0117005</Text>
          <Text style={styles.bodyText}>Email: {SUPPORT_CONTACT.email}</Text>
          <Text style={styles.bodyText}>Mobile: {SUPPORT_CONTACT.allMobilesDisplay}</Text>
          <Text style={styles.bodyText}>WhatsApp: {SUPPORT_CONTACT.whatsappNumbersDisplay}</Text>
          <Text style={styles.bodyText}>Address: 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</Text>
          <Text style={styles.bodyText}>Response SLA: Acknowledged within 24 hours, resolved within 15 days (IT Rules 2021).</Text>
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
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  content: {
    padding: 20,
    paddingBottom: 60,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
    marginBottom: 10,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16A34A',
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
  },
  lastUpdated: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 18,
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  disclaimerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 4,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  bulletItem: {
    flexDirection: 'row',
    marginTop: 6,
    paddingLeft: 4,
    gap: 6,
  },
  bulletDot: {
    fontSize: 14,
    color: '#2563EB',
    lineHeight: 20,
  },
  bulletText: {
    flex: 1,
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 19,
  },
});
