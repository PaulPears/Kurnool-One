import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORT_CONTACT } from '../config/contact';

export default function TermsScreen({ navigation }: any) {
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
          {language === 'en' ? 'Terms & Conditions' : 'నిబంధనలు & షరతులు'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.tagBadge}>
          <Ionicons name="document-text-outline" size={14} color="#2563EB" />
          <Text style={styles.tagText}>
            {language === 'en' ? 'Kurnool One User Agreement' : 'కర్నూలు వన్ యూజర్ అగ్రిమెంట్'}
          </Text>
        </View>

        <Text style={styles.mainTitle}>
          {language === 'en' ? 'Terms of Service' : 'సేవా నిబంధనలు'}
        </Text>
        <Text style={styles.lastUpdated}>
          {language === 'en' ? 'Last Updated: December 2026 • Operated by Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005' : 'చివరిగా నవీకరించబడింది: డిసెంబర్ 2026 • Virtual Net Hub (M Paul Pears)'}
        </Text>

        {/* Notice Card */}
        <View style={styles.noticeBox}>
          <Ionicons name="alert-circle" size={18} color="#B45309" style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noticeTitle}>
              {language === 'en' ? 'Notice to All Citizens & Merchants:' : 'పౌరులు మరియు వ్యాపారులకు గమనిక:'}
            </Text>
            <Text style={styles.noticeText}>
              {language === 'en'
                ? 'By downloading, accessing, or registering on Kurnool One (via mobile application or website), you agree to comply with and be bound by the following terms and conditions. If you disagree with any part of these terms, please discontinue use of the platform.'
                : 'కర్నూలు వన్ యాప్ లేదా వెబ్‌సైట్‌ను ఉపయోగించడం ద్వారా, మీరు ఈ క్రింది నిబంధనలకు కట్టుబడి ఉండటానికి అంగీకరిస్తున్నారు.'}
            </Text>
          </View>
        </View>

        {/* Section 1 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '1. Account Types & Roles' : '1. ఖాతా రకాలు & పాత్రలు'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Kurnool One distinguishes between commercial Businesses and individual Service Professionals. Users may register a commercial Business listing, an individual Professional profile, or both under the same account if they legitimately operate both. Commercial establishments must list under Business, and solo specialists (Doctors, Advocates, Freelancers, Technicians, Home Services) must list under Professional.'
              : 'కర్నూలు వన్ వ్యాపారాలు మరియు ప్రొఫెషనల్స్ మధ్య వ్యత్యాసాన్ని పాటిస్తుంది. అర్హత ఉన్న వినియోగదారులు ఒకే ఖాతాతో వ్యాపారం మరియు ప్రొఫెషనల్ ప్రొఫైల్ రెండింటినీ నమోదు చేసుకోవచ్చు.'}
          </Text>
        </View>

        {/* Section 2 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '2. Accuracy of Listing Information' : '2. లిస్టింగ్ సమాచార ఖచ్చితత్వం'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Merchants and Professionals represent that all posted details—including business addresses, phone numbers, visiting fees, service rates, and operational hours—are genuine and accurate. Kurnool One reserves the right to suspend or terminate any listing found providing misleading, fraudulent, or unlawful information.'
              : 'వ్యాపారులు మరియు నిపుణులు అందించే చిరునామా, ఫోన్ నంబర్ మరియు ఇతర వివరాలు ఖచ్చితమైనవి మరియు నిజమైనవిగా ఉండాలి.'}
          </Text>
        </View>

        {/* Section 3 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '3. Independent Directory & Platform Status' : '3. స్వతంత్ర వేదిక స్థితి'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Kurnool One operates solely as a civic discovery index connecting Kurnool residents with independent merchants, service providers, and local announcements. Kurnool One is not a party to any commercial contracts, warranties, transactions, or service disputes between users and listed merchants.'
              : 'కర్నూలు వన్ ఒక స్థానిక సమాచార వేదిక మాత్రమే. వినియోగదారులు మరియు వ్యాపారుల మధ్య జరిగే ఆర్థిక లావాదేవీలకు వేదిక బాధ్యత వహించదు.'}
          </Text>
        </View>

        {/* Section 4 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '4. Prohibited Content & Actions' : '4. నిషేధించబడిన కంటెంట్'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Users, merchants, and professionals may not upload unlawful, obscene, defamatory, predatory, or fraudulent content. Impersonation of government officials, municipal bodies, or registered trademarks is strictly prohibited and results in immediate permanent account termination.'
              : 'చట్టవిరుద్ధమైన, అసభ్యకరమైన లేదా నకిలీ సమాచారాన్ని పోస్ట్ చేయడం నిషేధించబడింది.'}
          </Text>
        </View>

        {/* Section 5 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '5. Eligibility, IP, Paid Visibility & Refunds' : '5. అర్హత, చందాలు & రీఫండ్ విధానం'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Users must be 18+ under the Indian Contract Act, 1872. By posting content, you confirm ownership and grant Kurnool One a revocable license to display your listing while active. Listing creation and account management inside this Android app are free. Optional paid visibility tiers have fixed non-recurring terms (no auto-renewal) and sync automatically across the Android app and KurnoolOne.com once active. In-app upgrades (when enabled) are billed via Google Play Billing and governed by Google Play’s refund policy; website purchases are billed via Cashfree (7-day eligibility window for duplicate charge or activation failure, credited in 5–7 working days for UPI/Cards and up to 10 working days for Net Banking/Wallets).'
              : 'వినియోగదారులు 18+ సంవత్సరాలు కలిగి ఉండాలి. ఈ Android యాప్‌లో లిస్టింగ్ నమోదు మరియు నిర్వహణ ఉచితం. ఐచ్ఛిక పెయిడ్ విజిబిలిటీ టైర్లు ఆటో-రెన్యువల్ లేకుండా నిర్ణీత కాలానికి ఉంటాయి మరియు యాక్టివ్ అయిన తర్వాత యాప్ మరియు వెబ్‌సైట్ రెండింటిలోనూ సింక్ అవుతాయి. ఇన్-యాప్ కొనుగోళ్లు Google Play Billing ద్వారా మరియు వెబ్‌సైట్ కొనుగోళ్లు Cashfree ద్వారా నిర్వహించబడతాయి.'}
          </Text>
        </View>

        {/* Section 6 */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '6. Limitation of Liability & Indemnification' : '6. బాధ్యత పరిమితి & రక్షణ'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? 'Kurnool One is provided "as-is" as an online directory. Virtual Net Hub (Proprietor: M Paul Pears) is not liable for indirect/consequential damages, force majeure events, or disputes between citizens and merchants; aggregate liability for any paid plan claim is capped at fees paid in the preceding 6 months. You agree to indemnify Virtual Net Hub against third-party claims arising from your listings or breach of these Terms.'
              : 'కర్నూలు వన్ ఒక స్వతంత్ర మధ్యవర్తి వేదిక. వినియోగదారులు మరియు వ్యాపారుల మధ్య జరిగే వివాదాలకు Virtual Net Hub (ప్రొప్రైటర్: M Paul Pears) బాధ్యత వహించదు.'}
          </Text>
        </View>

        {/* Section 7 */}
        <View style={[styles.section, { borderBottomWidth: 0 }]}>
          <Text style={styles.sectionHeading}>
            {language === 'en' ? '7. Jurisdiction, Grievance Officer & Operator' : '7. న్యాయ పరిధి & నిర్వాహకుల వివరాలు'}
          </Text>
          <Text style={styles.bodyText}>
            {language === 'en'
              ? `These terms are governed by the laws of India, with exclusive jurisdiction of competent courts in Kurnool, Andhra Pradesh. You may delete your account anytime in Settings or at kurnoolone.com/delete-account.\n\nOperator: Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005\nResident Grievance Officer (IT Rules 2021): M Paul Pears • Email: ${SUPPORT_CONTACT.email} • Mobile: ${SUPPORT_CONTACT.allMobilesDisplay} • WhatsApp: ${SUPPORT_CONTACT.whatsappNumbersDisplay} (Acknowledged in 24h, resolved in 15 days)\nAddress: 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India.`
              : `ఈ నిబంధనలు భారతదేశ చట్టాలకు మరియు కర్నూలు, ఆంధ్రప్రదేశ్ కోర్టుల పరిధికి లోబడి ఉంటాయి.\n\nనిర్వాహకులు: Virtual Net Hub (ప్రొప్రైటర్: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005\nఫిర్యాదుల అధికారి: M Paul Pears • ${SUPPORT_CONTACT.email} • మొబైల్: ${SUPPORT_CONTACT.allMobilesDisplay} • వాట్సాప్: ${SUPPORT_CONTACT.whatsappNumbersDisplay} (24 గంటల్లో స్పందన, 15 రోజుల్లో పరిష్కారం).`}
          </Text>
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
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
    marginBottom: 10,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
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
  noticeBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 4,
  },
  noticeText: {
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
});
