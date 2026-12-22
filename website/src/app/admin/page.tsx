'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import RevenueLedgerPanel from '@/components/admin/RevenueLedgerPanel';
import {
  ShieldCheck,
  Building2,
  UserCheck,
  Calendar,
  Compass,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
  RefreshCw,
  Plus,
  AlertTriangle,
  Star,
  Phone,
  MapPin,
  Clock,
  Tag,
  DollarSign,
  ChevronRight,
  TrendingUp,
  Landmark,
  Church,
  Lock,
  LogOut,
  Eye,
  Edit3,
  Layers,
  Sparkles,
  Check,
  X,
  Menu,
  Loader2,
  Sliders,
  HelpCircle,
  PhoneCall,
  MessageSquare,
  Mail,
  Key,
  ListOrdered,
  Bell,
  Send,
  Megaphone,
  Radio,
  HeartPulse,
  Home,
  ShoppingBag,
  Flame,
  Flag,
  Upload,
  Users,
  CreditCard,
  Video,
} from 'lucide-react';
import { db, auth } from '@/config/firebase';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  getDocs,
  getDoc,
  setDoc,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  increment,
  serverTimestamp,
  query,
  orderBy,
  limit,
  startAfter,
  getCountFromServer,
  where,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import {
  MASTER_CATEGORIES,
  PROFESSIONAL_CATEGORIES,
  fetchPlatformLeads,
  syncMasterCategoriesToFirestore,
  saveCategoryToFirestore,
  deleteCategoryFromFirestore,
  sendBroadcastNotification,
  fetchBroadcastNotifications,
  deleteBroadcastNotification,
  uploadAdminNewsImage,
  uploadAdminNewsVideo,
  BroadcastNotificationItem,
  LeadItem,
  CategoryItem,
  BusinessItem,
  ProfessionalItem,
  PlaceItem,
  NewsItem,
  HouseRentalItem,
  MarketplaceItem,
  OfferItem,
  fetchAllOffersAdmin,
  uploadMediaFile,
} from '@/services/directoryService';

export interface AuditLogItem {
  id: string;
  timestamp?: any;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  targetName?: string;
  details: string;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'subscriptions'
  | 'businesses'
  | 'professionals'
  | 'hot_deals'
  | 'reported_content'
  | 'places'
  | 'worship'
  | 'leads'
  | 'categories'
  | 'notifications'
  | 'news'
  | 'house_rentals'
  | 'marketplace'
  | 'partners'
  | 'deletion_requests'
  | 'activity_logs';

const ADMIN_ALLOWLIST = [
  'pearsrobert174@gmail.com',
  'kurnoolone1@gmail.com',
  'ananthashayana592@gmail.com',
  'chiyan150304@gmail.com',
  'admin@kurnoolone.com',
];

async function verifyAdminUser(uid: string, email: string | null): Promise<boolean> {
  if (email && ADMIN_ALLOWLIST.includes(email.toLowerCase())) return true;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const role = userSnap.data()?.role;
      return role === 'admin' || role === 'super_admin';
    }
  } catch {}
  return false;
}


export default function DedicatedAdminConsole() {
  // ─── AUTHENTICATION STATE ──────────────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loginError, setLoginError] = useState('');
  const [authChecking, setAuthChecking] = useState(true);

  // ─── TAB NAVIGATION ────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setVisibleCounts({});
  };

  // ─── DATA STATES ───────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [registeredUsers, setRegisteredUsers] = useState<any[]>([]);
  const [subscriptionsList, setSubscriptionsList] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalItem[]>([]);
  const [offersList, setOffersList] = useState<OfferItem[]>([]);
  const [reportsList, setReportsList] = useState<any[]>([]);
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [worshipPlaces, setWorshipPlaces] = useState<PlaceItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(MASTER_CATEGORIES);
  const [notificationsList, setNotificationsList] = useState<BroadcastNotificationItem[]>([]);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [rentalsList, setRentalsList] = useState<HouseRentalItem[]>([]);
  const [marketplaceList, setMarketplaceList] = useState<MarketplaceItem[]>([]);
  const [bazaarSellerFilter, setBazaarSellerFilter] = useState<'all' | 'business' | 'professional' | 'citizen'>('all');
  const [partnersList, setPartnersList] = useState<any[]>([]);
  const [deletionRequestsList, setDeletionRequestsList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [logFilterAction, setLogFilterAction] = useState('all');
  const [leadActionFilter, setLeadActionFilter] = useState<'all' | 'contact' | 'view'>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const ADMIN_PAGE_SIZE = 25;
  const BROADCAST_PAGE_SIZE = 10;
  const [dataError, setDataError] = useState<string | null>(null);
  const [worshipTypeFilter, setWorshipTypeFilter] = useState<'all' | 'temple' | 'masjid' | 'church'>('all');
  const [worshipSearch, setWorshipSearch] = useState('');
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({});
  const [overviewCounts, setOverviewCounts] = useState<Record<string, number>>({});
  const [expiryFilter, setExpiryFilter] = useState<'all' | 'expired' | 'expiring_7' | 'expiring_30' | 'paid' | 'free'>('all');
  const [expirySort, setExpirySort] = useState<'default' | 'expiry_soonest' | 'expiry_latest' | 'expired_first'>('default');
  const [dealsPushTab, setDealsPushTab] = useState<'pending' | 'sent'>('pending');
  const [hasMoreServer, setHasMoreServer] = useState<Record<string, boolean>>({});
  const [loadingMoreKey, setLoadingMoreKey] = useState<string | null>(null);
  const loadedTabsRef = React.useRef<Set<string>>(new Set());
  const cursorsRef = React.useRef<Record<string, QueryDocumentSnapshot<DocumentData> | null>>({});
  const [ownerAccountsMap, setOwnerAccountsMap] = useState<Record<string, { email?: string; phone?: string; name?: string }>>({});
  const ownerAccountsCacheRef = React.useRef<Set<string>>(new Set());
  const newsModalOpenRef = React.useRef<boolean>(false);

  const hydrateOwnerAccounts = async (uids: (string | undefined)[]) => {
    const missing = Array.from(new Set(uids.filter((u): u is string => Boolean(u && !ownerAccountsCacheRef.current.has(u)))));
    if (missing.length === 0) return;
    missing.forEach((u) => ownerAccountsCacheRef.current.add(u));
    const results = await Promise.all(
      missing.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'users', uid));
          if (!snap.exists()) return null;
          const d = snap.data();
          return [uid, { email: d.email || '', phone: d.phone || d.phoneNumber || '', name: d.fullName || d.displayName || d.name || '' }] as const;
        } catch {
          ownerAccountsCacheRef.current.delete(uid);
          return null;
        }
      })
    );
    const additions: Record<string, { email?: string; phone?: string; name?: string }> = {};
    for (const r of results) {
      if (r) additions[r[0]] = r[1];
    }
    if (Object.keys(additions).length > 0) {
      setOwnerAccountsMap((prev) => ({ ...prev, ...additions }));
    }
  };

  const resolveOwnerEmail = React.useCallback((item: { ownerEmail?: string; email?: string; ownerUid?: string; userId?: string; createdBy?: string }): string => {
    const raw = (item.ownerEmail || item.email || item.createdBy || '').trim();
    if (raw && raw !== 'Registered User' && raw !== 'Registered Pro' && raw.includes('@')) return raw;
    const uid = item.ownerUid || item.userId;
    if (uid && ownerAccountsMap[uid]?.email) return ownerAccountsMap[uid].email!;
    if (raw && raw !== 'Registered User' && raw !== 'Registered Pro') return raw;
    return '';
  }, [ownerAccountsMap]);
  const getVisibleCount = (key: string) => visibleCounts[key] || ADMIN_PAGE_SIZE;
  const loadMoreRows = async (key: AdminTab) => {
    setVisibleCounts((prev) => ({ ...prev, [key]: (prev[key] || ADMIN_PAGE_SIZE) + ADMIN_PAGE_SIZE }));
    if (hasMoreServer[key] && cursorsRef.current[key]) {
      setLoadingMoreKey(key);
      try {
        await loadTabData(key, true);
      } finally {
        setLoadingMoreKey(null);
      }
    }
  };
  const [payoutModalPartner, setPayoutModalPartner] = useState<any | null>(null);
  const [referralsModalPartner, setReferralsModalPartner] = useState<any | null>(null);
  const [payoutUtr, setPayoutUtr] = useState('');
  const [processingPayout, setProcessingPayout] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [notificationForm, setNotificationForm] = useState({
    title: '',
    body: '',
    category: 'general' as BroadcastNotificationItem['category'],
    targetAudience: 'all' as BroadcastNotificationItem['targetAudience'],
    actionUrl: '/offers',
    imageUrl: '',
  });

  // Deal Form & Modal
  const [showDealModal, setShowDealModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<OfferItem | null>(null);
  const [dealForm, setDealForm] = useState({
    title_en: '',
    title_te: '',
    description_en: '',
    description_te: '',
    discountText: '',
    businessName: '',
    validUntil: '',
    category: 'clothing_fashion',
    phone: '',
    bannerUrl: '',
  });

  // Upload progress indicators
  const [uploadingDealBanner, setUploadingDealBanner] = useState(false);
  const [uploadingPlacePhoto, setUploadingPlacePhoto] = useState(false);
  const [uploadingNotifBanner, setUploadingNotifBanner] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminHelpModal, setShowAdminHelpModal] = useState(false);
  const [syncingCategories, setSyncingCategories] = useState(false);
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCatForm, setNewCatForm] = useState({ id: '', name_en: '', name_te: '', icon: 'Tag', color: '#2563EB', subcategories: '' });
  const [showAddSubcatModal, setShowAddSubcatModal] = useState<string | null>(null);
  const [newSubcatName, setNewSubcatName] = useState('');
  const [newSubcatNameTe, setNewSubcatNameTe] = useState('');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [showPlaceModal, setShowPlaceModal] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [showPostNewsModal, setShowPostNewsModal] = useState(false);
  const [postingAdminNews, setPostingAdminNews] = useState(false);
  const [uploadingNewsImage, setUploadingNewsImage] = useState(false);
  const [uploadingNewsVideo, setUploadingNewsVideo] = useState(false);
  const [newsVideoProgress, setNewsVideoProgress] = useState(0);
  const [adminNewsForm, setAdminNewsForm] = useState<{
    title_en: string;
    title_te: string;
    summary_en: string;
    category: string;
    source: string;
    mediaType: 'image' | 'video';
    imageUrl: string;
    videoUrl: string;
    videoThumbnailUrl: string;
    videoAspectRatio: '9:16' | '16:9' | '1:1';
    youtubeUrl: string;
  }>({
    title_en: '',
    title_te: '',
    summary_en: '',
    category: 'Civic',
    source: 'Kurnool One News Desk',
    mediaType: 'image',
    imageUrl: '',
    videoUrl: '',
    videoThumbnailUrl: '',
    videoAspectRatio: '9:16',
    youtubeUrl: '',
  });
  const [partnerReferralsData, setPartnerReferralsData] = useState<{ businesses: any[]; pros: any[]; loading: boolean }>({
    businesses: [],
    pros: [],
    loading: false,
  });

  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    open: boolean;
    type: 'business' | 'professional' | 'place';
    id: string;
    title: string;
    phone?: string;
  } | null>(null);

  const [manualSubModal, setManualSubModal] = useState<{
    open: boolean;
    entityType: 'business' | 'professional';
    entityId: string;
    entityName: string;
    phone?: string;
  } | null>(null);
  const [subPlanChoice, setSubPlanChoice] = useState<'standard' | 'premium' | 'elite'>('premium');
  const [subExpiryDays, setSubExpiryDays] = useState<number>(365);
  const [subPaymentRef, setSubPaymentRef] = useState<string>('Admin Manual Upgrade');
  const [grantingSub, setGrantingSub] = useState<boolean>(false);

  // Forms
  const [placeForm, setPlaceForm] = useState<{
    type: PlaceItem['type'];
    name_en: string;
    name_te: string;
    description_en: string;
    description_te: string;
    address: string;
    timings: string;
    entryFee: string;
    bestTimeToVisit: string;
    dressCodeRules: string;
    photos: string;
    mapUrl?: string;
    latitude: number;
    longitude: number;
    isPromoted: boolean;
  }>({
    type: 'landmark' as PlaceItem['type'],
    name_en: '',
    name_te: '',
    description_en: '',
    description_te: '',
    address: '',
    timings: '09:00 AM - 06:00 PM',
    entryFee: 'Free',
    bestTimeToVisit: 'Morning & Evening',
    dressCodeRules: '',
    photos: '',
    mapUrl: '',
    latitude: 15.8281,
    longitude: 78.0373,
    isPromoted: false,
  });

  useEffect(() => {
    if (!referralsModalPartner) {
      setPartnerReferralsData({ businesses: [], pros: [], loading: false });
      return;
    }
    const pCode = (referralsModalPartner.partnerCode || `KNL-${referralsModalPartner.phone?.slice(-4) || ''}`).toUpperCase();
    if (!pCode) return;
    let active = true;
    setPartnerReferralsData({ businesses: [], pros: [], loading: true });
    Promise.all([
      getDocs(query(collection(db, 'businesses'), where('partnerCode', '==', pCode), limit(200))),
      getDocs(query(collection(db, 'professionals'), where('partnerCode', '==', pCode), limit(200))),
    ])
      .then(([bSnap, pSnap]) => {
        if (!active) return;
        setPartnerReferralsData({
          businesses: bSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
          pros: pSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
          loading: false,
        });
      })
      .catch(() => {
        if (active) setPartnerReferralsData({ businesses: [], pros: [], loading: false });
      });
    return () => {
      active = false;
    };
  }, [referralsModalPartner]);

  // ─── AUTH CHECK ON MOUNT (Firebase Auth session verified against allowlist/role) ──
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const ok = await verifyAdminUser(fbUser.uid, fbUser.email);
        setIsAuthenticated(ok);
      } else {
        setIsAuthenticated(false);
      }
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  const logAdminAction = async (action: string, targetType: string, targetId: string, details: string, targetName?: string) => {
    try {
      const currentAdmin = auth.currentUser?.email || adminEmail || 'admin@kurnoolone.com';
      await addDoc(collection(db, 'admin_audit_logs'), {
        timestamp: serverTimestamp(),
        adminEmail: currentAdmin,
        action,
        targetType,
        targetId,
        targetName: targetName || '',
        details,
      });
      // Prepend to local state
      setAuditLogs(prev => [
        {
          id: `local_${Date.now()}`,
          timestamp: new Date(),
          adminEmail: currentAdmin,
          action,
          targetType,
          targetId,
          targetName: targetName || '',
          details,
        },
        ...prev,
      ]);
    } catch (err) {
      console.warn('Audit log write non-fatal:', err);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setLoginError('');
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      const email = res.user?.email || '';
      const isAuthorized = await verifyAdminUser(res.user.uid, email);
      if (isAuthorized) {
        setIsAuthenticated(true);
        setToast(`Logged in as Administrator (${email})`);
        await logAdminAction('admin_login', 'auth', res.user.uid, `Google One-Click Login by ${email}`);
      } else {
        await signOut(auth).catch(() => {});
        setLoginError(`Access denied: ${email} is not authorized for the Administrator console.`);
      }
    } catch (err: any) {
      setLoginError('Google sign in error: ' + (err.message || 'Popup closed or interrupted.'));
    }
  };

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const email = adminEmail.trim();
    const pass = adminPassword.trim();
    if (!email || !pass) {
      setLoginError('Please enter both Email and Password.');
      return;
    }

    try {
      const res = await signInWithEmailAndPassword(auth, email, pass);
      const isAuthorized = await verifyAdminUser(res.user.uid, res.user.email);
      if (!isAuthorized) {
        await signOut(auth).catch(() => {});
        setLoginError(`Access denied: ${res.user.email || email} is not an authorized administrator.`);
        return;
      }
      setIsAuthenticated(true);
      setToast(`Logged in as Administrator (${res.user.email || email})`);
      await logAdminAction('admin_login', 'auth', res.user.uid, `Email Login by ${email}`);
      return;
    } catch (firebaseErr: any) {
      setLoginError('Authentication failed: Invalid administrator email or password. You can also sign in using Google below.');
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('kurnool_admin_session');
    } catch {}
    loadedTabsRef.current.clear();
    cursorsRef.current = {};
    setDataError(null);
    setIsAuthenticated(false);
    setAdminPassword('');
  };

  // Toast Helper
  const setToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ─── LIGHTWEIGHT OVERVIEW COUNTS (getCountFromServer: ~1 read per 1,000 docs) ───
  const loadOverviewCounts = async () => {
    const countOf = async (colName: string): Promise<number> => {
      try {
        const snap = await getCountFromServer(collection(db, colName));
        return snap.data().count;
      } catch {
        return 0;
      }
    };
    const [
      bizC,
      proC,
      placesC,
      worshipC,
      leadsC,
      offersC,
      marketC,
      rentalsC,
      newsC,
      partnersC,
      subsC,
      usersC,
      delC,
      reportsC,
      installsC,
      notifsC,
    ] = await Promise.all([
      countOf('businesses'),
      countOf('professionals'),
      countOf('places'),
      countOf('places_of_worship'),
      countOf('leads'),
      countOf('promotions'),
      countOf('marketplace'),
      countOf('house_rentals'),
      countOf('news'),
      countOf('partners'),
      countOf('subscriptions'),
      countOf('users'),
      countOf('deletion_requests'),
      countOf('reports'),
      countOf('app_installs'),
      countOf('broadcast_notifications'),
    ]);
    setOverviewCounts({
      businesses: bizC,
      professionals: proC,
      places: placesC,
      worship: worshipC,
      leads: leadsC,
      hot_deals: offersC,
      marketplace: marketC,
      house_rentals: rentalsC,
      news: newsC,
      partners: partnersC,
      subscriptions: subsC,
      users: usersC,
      deletion_requests: delC,
      reported_content: reportsC,
      app_installs: installsC,
      notifications: notifsC,
    });
  };

  // ─── LAZY PER-TAB FIRESTORE LOADER WITH TRUE startAfter(25) CURSOR PAGINATION ───
  const loadTabData = async (tab: AdminTab, append = false) => {
    if (!append) {
      setRefreshing(true);
      setDataError(null);
    }
    try {
      const cursor = append ? cursorsRef.current[tab] : null;

      if (tab === 'overview') {
        await loadOverviewCounts();
      } else if (tab === 'businesses') {
        const q = cursor
          ? query(collection(db, 'businesses'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'businesses'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          ownerEmail: d.data().ownerEmail || d.data().email || '',
        })) as BusinessItem[];
        cursorsRef.current.businesses = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, businesses: snap.docs.length === ADMIN_PAGE_SIZE }));
        setBusinesses((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
        void hydrateOwnerAccounts(items.map((i) => i.ownerUid || (i as any).userId));
      } else if (tab === 'professionals') {
        const q = cursor
          ? query(collection(db, 'professionals'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'professionals'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          ownerEmail: d.data().ownerEmail || d.data().email || '',
          email: d.data().email || d.data().ownerEmail || '',
        })) as ProfessionalItem[];
        cursorsRef.current.professionals = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, professionals: snap.docs.length === ADMIN_PAGE_SIZE }));
        setProfessionals((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
        void hydrateOwnerAccounts(items.map((i) => i.userId || (i as any).ownerUid));
      } else if (tab === 'leads') {
        const q = cursor
          ? query(collection(db, 'leads'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as LeadItem));
        cursorsRef.current.leads = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, leads: snap.docs.length === ADMIN_PAGE_SIZE }));
        setLeads((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'marketplace') {
        const q = cursor
          ? query(collection(db, 'marketplace'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'marketplace'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MarketplaceItem));
        cursorsRef.current.marketplace = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, marketplace: snap.docs.length === ADMIN_PAGE_SIZE }));
        setMarketplaceList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'subscriptions') {
        // Handled directly inside RevenueLedgerPanel with server limit(50) + Excel export
      } else if (tab === 'users') {
        const q = cursor
          ? query(collection(db, 'users'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'users'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => {
          const uData = d.data();
          return {
            id: d.id,
            phone: uData.phone || uData.phoneNumber || 'Google / Email User',
            userId: d.id,
            role: uData.role || (uData.hasBusiness ? 'business' : uData.hasProfessional ? 'professional' : 'user'),
            fullName: uData.fullName || uData.displayName || uData.name || 'Citizen User',
            email: uData.email || '',
            createdAt: uData.createdAt,
            activationCode: `KNL-${d.id.slice(-4).toUpperCase()}`,
            plan: uData.planId || (uData.hasBusiness ? 'Merchant Listing' : uData.hasProfessional ? 'Professional' : 'Standard Citizen'),
            status: uData.isBanned ? 'banned' : 'active',
            linkedBusiness: uData.hasBusiness ? 'Registered Business' : null,
            linkedProfessional: uData.hasProfessional ? 'Registered Professional' : null,
          };
        });
        cursorsRef.current.users = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, users: snap.docs.length === ADMIN_PAGE_SIZE }));
        setRegisteredUsers((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
        setOwnerAccountsMap((prev) => {
          const next = { ...prev };
          items.forEach((u) => {
            ownerAccountsCacheRef.current.add(u.id);
            const cleanPhone = u.phone && u.phone !== 'Google / Email User' ? u.phone : '';
            next[u.id] = { email: u.email, phone: cleanPhone, name: u.fullName };
          });
          return next;
        });
      } else if (tab === 'activity_logs') {
        const q = cursor
          ? query(collection(db, 'admin_audit_logs'), orderBy('timestamp', 'desc'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'admin_audit_logs'), orderBy('timestamp', 'desc'), limit(ADMIN_PAGE_SIZE));
        const adminLogsSnap = await getDocs(q).catch(() => null);
        const adminLogs = adminLogsSnap
          ? adminLogsSnap.docs.map((d) => ({ id: d.id, ...d.data(), actorType: 'admin' } as unknown as AuditLogItem))
          : [];
        cursorsRef.current.activity_logs = adminLogsSnap?.docs[adminLogsSnap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, activity_logs: (adminLogsSnap?.docs.length || 0) === ADMIN_PAGE_SIZE }));
        let userLogs: AuditLogItem[] = [];
        if (!append) {
          const userLogsSnap = await getDocs(query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(25))).catch(() => null);
          userLogs = userLogsSnap
            ? userLogsSnap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  timestamp: data.timestamp,
                  adminEmail: data.actorPhone || data.actorEmail || (data.actorUid && data.actorUid !== 'guest' ? `UID: ${data.actorUid.slice(0, 8)}...` : 'Citizen User'),
                  action: data.actionType || 'user_action',
                  targetType: data.metadata?.category || data.metadata?.reportType || 'user_activity',
                  targetId: data.metadata?.dealId || data.metadata?.itemId || d.id,
                  targetName: data.details || 'User Action',
                  details: data.details || 'User event recorded on Kurnool One',
                  actorType: 'user',
                } as AuditLogItem;
              })
            : [];
        }
        setAuditLogs((prev) => {
          const merged = append ? [...prev, ...adminLogs.filter((i) => !prev.some((x) => x.id === i.id))] : [...adminLogs, ...userLogs];
          return merged.sort((a, b) => {
            const tA = (a.timestamp as any)?.seconds || (a.timestamp instanceof Date ? a.timestamp.getTime() / 1000 : 0);
            const tB = (b.timestamp as any)?.seconds || (b.timestamp instanceof Date ? b.timestamp.getTime() / 1000 : 0);
            return tB - tA;
          });
        });
      } else if (tab === 'places') {
        const snap = await getDocs(query(collection(db, 'places'), limit(100)));
        setPlaces(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlaceItem)));
      } else if (tab === 'worship') {
        const snap = await getDocs(query(collection(db, 'places_of_worship'), limit(100)));
        setWorshipPlaces(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlaceItem)));
      } else if (tab === 'categories') {
        const snap = await getDocs(query(collection(db, 'categories'), limit(100)));
        if (!snap.empty) {
          setCategoriesList(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CategoryItem)));
        }
      } else if (tab === 'notifications') {
        const q = cursor
          ? query(collection(db, 'broadcast_notifications'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(BROADCAST_PAGE_SIZE))
          : query(collection(db, 'broadcast_notifications'), orderBy('createdAt', 'desc'), limit(BROADCAST_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => {
          const raw: any = d.data();
          const sentAt =
            raw.sentAt ||
            (raw.createdAt?.toDate
              ? raw.createdAt.toDate().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
              : 'Recently');
          return { id: d.id, ...raw, sentAt } as BroadcastNotificationItem;
        });
        cursorsRef.current.notifications = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, notifications: snap.docs.length === BROADCAST_PAGE_SIZE }));
        setNotificationsList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'news') {
        const q = cursor
          ? query(collection(db, 'news'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'news'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as NewsItem));
        cursorsRef.current.news = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, news: snap.docs.length === ADMIN_PAGE_SIZE }));
        setNewsList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'house_rentals') {
        const q = cursor
          ? query(collection(db, 'house_rentals'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'house_rentals'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as HouseRentalItem));
        cursorsRef.current.house_rentals = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, house_rentals: snap.docs.length === ADMIN_PAGE_SIZE }));
        setRentalsList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'deletion_requests') {
        const q = cursor
          ? query(collection(db, 'deletion_requests'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'deletion_requests'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        cursorsRef.current.deletion_requests = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, deletion_requests: snap.docs.length === ADMIN_PAGE_SIZE }));
        setDeletionRequestsList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'partners') {
        const q = cursor
          ? query(collection(db, 'partners'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'partners'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        cursorsRef.current.partners = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, partners: snap.docs.length === ADMIN_PAGE_SIZE }));
        setPartnersList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'hot_deals') {
        const q = cursor
          ? query(collection(db, 'promotions'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'promotions'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as OfferItem));
        cursorsRef.current.hot_deals = snap.docs[snap.docs.length - 1] || null;
        setHasMoreServer((p) => ({ ...p, hot_deals: snap.docs.length === ADMIN_PAGE_SIZE }));
        setOffersList((prev) => (append ? [...prev, ...items.filter((i) => !prev.some((x) => x.id === i.id))] : items));
      } else if (tab === 'reported_content') {
        const repQuery = cursor
          ? query(collection(db, 'reports'), startAfter(cursor), limit(ADMIN_PAGE_SIZE))
          : query(collection(db, 'reports'), limit(ADMIN_PAGE_SIZE));
        const directRepSnap = await getDocs(repQuery);
        const postRepSnap = !append
          ? await getDocs(query(collection(db, 'posts'), where('reportCount', '>', 0), limit(ADMIN_PAGE_SIZE))).catch(() => null)
          : null;
        const aggregatedReports: any[] = [];
        if (directRepSnap && !directRepSnap.empty) {
          directRepSnap.forEach((d) => {
            const raw: any = d.data();
            if (raw.status === 'dismissed' || raw.status === 'resolved') return;
            aggregatedReports.push({ id: d.id, sourceCollection: 'reports', reportType: raw.reportType || raw.itemType || 'listing_or_general', ...raw });
          });
          cursorsRef.current.reported_content = directRepSnap.docs[directRepSnap.docs.length - 1] || null;
          setHasMoreServer((p) => ({ ...p, reported_content: directRepSnap.docs.length === ADMIN_PAGE_SIZE }));
        } else {
          setHasMoreServer((p) => ({ ...p, reported_content: false }));
        }
        if (postRepSnap && !postRepSnap.empty) {
          postRepSnap.forEach((d) => aggregatedReports.push({ id: d.id, sourceCollection: 'posts', reportType: 'community_post', ...d.data() }));
        }
        aggregatedReports.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setReportsList((prev) => (append ? [...prev, ...aggregatedReports.filter((i) => !prev.some((x) => x.id === i.id))] : aggregatedReports));
      }

      loadedTabsRef.current.add(tab);
    } catch (err: any) {
      console.error(`Failed to load admin tab (${tab}):`, err);
      setDataError(`Failed to load ${tab}: ${err?.message || 'Permission or network error. Please refresh or re-login.'}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refresh ONLY the active tab + lightweight overview counts (saves 95%+ Firestore reads)
  const loadData = async () => {
    await Promise.all([
      loadOverviewCounts(),
      activeTab !== 'overview' ? loadTabData(activeTab, false) : Promise.resolve(),
    ]);
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    if (Object.keys(overviewCounts).length === 0) {
      loadOverviewCounts().finally(() => setLoading(false));
    }
    if (activeTab !== 'overview' && !loadedTabsRef.current.has(activeTab)) {
      loadTabData(activeTab, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, activeTab]);

  // ─── ACTIONS: HOT DEALS & OFFERS ──────────────────────────────────────────
  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealForm.title_en.trim() || !dealForm.discountText.trim() || !dealForm.businessName.trim()) {
      alert('Please fill in Title, Discount Text, and Business Name.');
      return;
    }
    try {
      const dealData: any = {
        title_en: dealForm.title_en.trim(),
        title_te: dealForm.title_te.trim() || dealForm.title_en.trim(),
        description_en: dealForm.description_en.trim(),
        description_te: dealForm.description_te.trim(),
        discountText: dealForm.discountText.trim(),
        businessName: dealForm.businessName.trim(),
        validUntil: dealForm.validUntil.trim() || 'Valid this month',
        category: dealForm.category || 'clothing_fashion',
        phone: dealForm.phone.trim(),
        bannerUrl: dealForm.bannerUrl.trim() || 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800',
        images: dealForm.bannerUrl ? [dealForm.bannerUrl.trim()] : ['https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800'],
        updatedAt: serverTimestamp(),
      };
      if (editingDeal) {
        await updateDoc(doc(db, 'promotions', editingDeal.id), dealData);
        await logAdminAction('update_deal', 'promotions', editingDeal.id, `Updated deal "${dealForm.title_en}"`);
        setToast('Offer updated successfully!');
      } else {
        dealData.createdAt = serverTimestamp();
        dealData.status = 'active';
        dealData.isFeatured = true;
        const res = await addDoc(collection(db, 'promotions'), dealData);
        await logAdminAction('create_deal', 'promotions', res.id, `Created deal "${dealForm.title_en}"`);

        // Immediate Push Notification Broadcast to all users (in-app + mobile push API)
        let pushNote = '';
        try {
          const discount = dealForm.discountText.trim() || 'Special Offer';
          const store = dealForm.businessName.trim() || 'Kurnool Merchant';
          const dealTitle = `🔥 Hot Deal: ${discount} at ${store}`;
          const dealBody = `${dealForm.title_en.trim()} • Tap to view deal on Kurnool One!`;
          await addDoc(collection(db, 'broadcast_notifications'), {
            title: dealTitle,
            body: dealBody,
            category: 'deal',
            targetAudience: 'all',
            actionUrl: '/offers',
            imageUrl: dealData.bannerUrl || '',
            createdAt: serverTimestamp(),
          });
          const idToken = await auth.currentUser?.getIdToken();
          if (idToken) {
            const pRes = await fetch('/api/notifications/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
              body: JSON.stringify({
                title: dealTitle,
                body: dealBody,
                targetScreen: 'Offers',
                targetAudience: 'all',
                imageUrl: dealData.bannerUrl || '',
              }),
            });
            const pData = await pRes.json().catch(() => ({}));
            if (pRes.ok && pData.sentCount > 0) {
              pushNote = ` (Sent push to ${pData.sentCount} mobile devices!)`;
            }
          }
        } catch (notifErr) {
          console.warn('Push broadcast note:', notifErr);
        }

        setToast(`New deal published live!${pushNote}`);
      }
      setShowDealModal(false);
      setEditingDeal(null);
      setDealForm({
        title_en: '',
        title_te: '',
        description_en: '',
        description_te: '',
        discountText: '',
        businessName: '',
        validUntil: '',
        category: 'clothing_fashion',
        phone: '',
        bannerUrl: '',
      });
      await loadTabData('hot_deals', false);
    } catch (err: any) {
      alert('Error saving deal: ' + err.message);
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!confirm('Are you sure you want to permanently delete this deal?')) return;
    try {
      await deleteDoc(doc(db, 'promotions', dealId));
      await logAdminAction('delete_deal', 'promotions', dealId, 'Deleted deal');
      setOffersList((prev) => prev.filter((o) => o.id !== dealId));
      setToast('Deal deleted from platform.');
    } catch (err: any) {
      alert('Error deleting deal: ' + err.message);
    }
  };

  const handleToggleDealFeature = async (dealId: string, current: boolean = false) => {
    try {
      await updateDoc(doc(db, 'promotions', dealId), { isFeatured: !current });
      await logAdminAction('update_tier', 'promotions', dealId, `${!current ? 'Featured' : 'Unfeatured'} deal`);
      setOffersList((prev) => prev.map((o) => (o.id === dealId ? { ...o, isFeatured: !current } : o)));
      setToast(current ? 'Deal unfeatured' : 'Deal marked as Featured on app & website!');
    } catch (err: any) {
      alert('Error updating deal: ' + err.message);
    }
  };

  const handleBroadcastDealPush = async (deal: any) => {
    if (deal.pushSent) {
      alert('Push notification was already sent for this deal. Duplicate broadcasts are locked.');
      return;
    }
    try {
      const discount = deal.discountText || 'Special Offer';
      const store = deal.businessName || 'Kurnool Merchant';
      const pushTitle = `🔥 Hot Deal: ${discount} at ${store}`;
      const pushBody = `${deal.title_en} • Tap to view deal on Kurnool One!`;
      const pushImage = deal.bannerUrl || (deal.images && deal.images[0]) || '';

      await addDoc(collection(db, 'broadcast_notifications'), {
        title: pushTitle,
        body: pushBody,
        category: 'deal',
        targetAudience: 'all',
        actionUrl: '/offers',
        imageUrl: pushImage,
        createdAt: serverTimestamp(),
      });

      let pushNote = '';
      let sentCount = 0;
      try {
        const idToken = await auth.currentUser?.getIdToken();
        if (idToken) {
          const pushRes = await fetch('/api/notifications/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              title: pushTitle,
              body: pushBody,
              targetScreen: 'Offers',
              imageUrl: pushImage,
            }),
          });
          const pushData = await pushRes.json();
          if (pushRes.ok && pushData.success) {
            sentCount = Number(pushData.sentCount || 0);
            pushNote =
              sentCount > 0
                ? ` (Delivered push to ${sentCount} mobile devices!)`
                : ' (Saved in-app; 0 registered push tokens yet)';
          }
        }
      } catch (pushErr) {
        console.warn('Deal push delivery warning:', pushErr);
      }

      // Lock deal so duplicate push notifications cannot be sent again
      const sentAtIso = new Date().toISOString();
      await updateDoc(doc(db, 'promotions', deal.id), {
        pushSent: true,
        pushSentAt: sentAtIso,
        pushSentCount: sentCount,
      });
      setOffersList((prev) =>
        prev.map((o: any) => (o.id === deal.id ? { ...o, pushSent: true, pushSentAt: sentAtIso, pushSentCount: sentCount } : o))
      );

      await logAdminAction('broadcast_push', 'promotions', deal.id, `Broadcasted push notification for deal "${deal.title_en}"${pushNote}`);
      setToast(`Instant push sent for "${deal.title_en}"!${pushNote}`);
    } catch (e: any) {
      alert('Broadcast push failed: ' + e.message);
    }
  };

  // ─── ACTIONS: REPORTED CONTENT MODERATION ──────────────────────────────────
  const handleDismissReport = async (reportItem: any) => {
    try {
      if (reportItem.sourceCollection === 'posts') {
        await updateDoc(doc(db, 'posts', reportItem.id), { reportCount: 0 });
      } else {
        await deleteDoc(doc(db, 'reports', reportItem.id));
      }
      await logAdminAction('dismiss_report', 'report', reportItem.id, 'Report dismissed by admin');
      setReportsList((prev) => prev.filter((r) => r.id !== reportItem.id));
      setToast('Report dismissed.');
    } catch (err: any) {
      alert('Error dismissing report: ' + err.message);
    }
  };

  const handleDeleteReportedItem = async (reportItem: any) => {
    if (!confirm('Are you sure you want to delete this reported item from the platform?')) return;
    try {
      if (reportItem.sourceCollection === 'posts') {
        await deleteDoc(doc(db, 'posts', reportItem.id));
      } else if (reportItem.targetCollection && reportItem.targetId) {
        await deleteDoc(doc(db, reportItem.targetCollection, reportItem.targetId)).catch(() => {});
        await deleteDoc(doc(db, 'reports', reportItem.id));
      } else {
        await deleteDoc(doc(db, 'reports', reportItem.id));
      }
      await logAdminAction('delete_reported_item', 'report', reportItem.id, 'Offending reported item removed by admin');
      setReportsList((prev) => prev.filter((r) => r.id !== reportItem.id));
      setToast('Reported content deleted from platform.');
    } catch (err: any) {
      alert('Error deleting reported item: ' + err.message);
    }
  };

  // ─── DIRECT FILE UPLOAD HELPERS ───────────────────────────────────────────
  const handleUploadDealBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDealBanner(true);
    try {
      const url = await uploadMediaFile(file, 'deals');
      setDealForm(prev => ({ ...prev, bannerUrl: url }));
      setToast('Deal image uploaded successfully!');
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploadingDealBanner(false);
    }
  };

  const handleUploadPlacePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPlacePhoto(true);
    try {
      const url = await uploadMediaFile(file, 'places');
      setPlaceForm(prev => ({
        ...prev,
        photos: prev.photos ? `${prev.photos}\n${url}` : url,
      }));
      setToast('Place photo uploaded!');
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploadingPlacePhoto(false);
    }
  };

  const handleUploadNotifBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNotifBanner(true);
    try {
      const url = await uploadMediaFile(file, 'notifications');
      setNotificationForm(prev => ({ ...prev, imageUrl: url }));
      setToast('Notification banner uploaded!');
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploadingNotifBanner(false);
    }
  };

  // ─── ACTIONS: NEWS & CITY UPDATES ────────────────────────────────────────
  const handleApproveNews = async (newsId: string) => {
    try {
      await updateDoc(doc(db, 'news', newsId), { status: 'published' });
      await logAdminAction('approve_news', 'news', newsId, 'City update approved and published live');
      setNewsList((prev) => prev.map((n) => (n.id === newsId ? { ...n, status: 'published' } : n)));
      setToast('City update approved and published live!');
    } catch (err: any) {
      alert('Error approving update: ' + err.message);
    }
  };

  const handleRejectNews = async (newsId: string) => {
    if (!confirm('Reject and delete this submission?')) return;
    try {
      await deleteDoc(doc(db, 'news', newsId));
      await logAdminAction('reject_news', 'news', newsId, 'City update submission rejected and deleted');
      setNewsList((prev) => prev.filter((n) => n.id !== newsId));
      setToast('Submission removed.');
    } catch (err: any) {
      alert('Error rejecting submission: ' + err.message);
    }
  };

  // ─── ACTIONS: HOUSE RENTALS ───────────────────────────────────────────────
  const handleApproveRental = async (rentalId: string) => {
    try {
      await updateDoc(doc(db, 'house_rentals', rentalId), { status: 'available' });
      await logAdminAction('verify_business', 'house_rentals', rentalId, 'Approved house rental listing');
      setRentalsList((prev) => prev.map((r) => (r.id === rentalId ? { ...r, status: 'available' } : r)));
      setToast('House rental listing approved & live!');
    } catch (err: any) {
      alert('Error approving rental: ' + err.message);
    }
  };

  const handleToggleRentalAvailability = async (rentalId: string, currentStatus: string) => {
    try {
      const next = currentStatus === 'available' ? 'rented' : 'available';
      await updateDoc(doc(db, 'house_rentals', rentalId), { status: next });
      await logAdminAction('update_rental_status', 'house_rentals', rentalId, `Set rental status to ${next}`);
      setRentalsList((prev) => prev.map((r) => (r.id === rentalId ? { ...r, status: next } : r)));
      setToast('Rental status updated!');
    } catch (err: any) {
      alert('Error updating rental: ' + err.message);
    }
  };

  const handleDeleteRental = async (rentalId: string) => {
    if (!confirm('Are you sure you want to delete this house rental listing?')) return;
    try {
      await deleteDoc(doc(db, 'house_rentals', rentalId));
      await logAdminAction('delete', 'house_rentals', rentalId, 'Deleted house rental listing');
      setRentalsList((prev) => prev.filter((r) => r.id !== rentalId));
      setToast('Rental listing removed.');
    } catch (err: any) {
      alert('Error deleting rental: ' + err.message);
    }
  };

  // ─── ACTIONS: MARKETPLACE ─────────────────────────────────────────────────
  const handleToggleMarketplaceStatus = async (itemId: string, currentStatus: string) => {
    try {
      const next = currentStatus === 'active' ? 'suspended' : 'active';
      await updateDoc(doc(db, 'marketplace', itemId), { status: next });
      await logAdminAction('update_marketplace_status', 'marketplace', itemId, `Set marketplace status to ${next}`);
      setMarketplaceList((prev) => prev.map((m) => (m.id === itemId ? { ...m, status: next } : m)));
      setToast('Marketplace status updated!');
    } catch (err: any) {
      alert('Error updating marketplace status: ' + err.message);
    }
  };

  const handleDeleteMarketplace = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this marketplace listing?')) return;
    try {
      await deleteDoc(doc(db, 'marketplace', itemId));
      await logAdminAction('delete', 'marketplace', itemId, 'Deleted marketplace listing');
      setMarketplaceList((prev) => prev.filter((m) => m.id !== itemId));
      setToast('Marketplace listing removed.');
    } catch (err: any) {
      alert('Error deleting marketplace item: ' + err.message);
    }
  };

  // ─── ACTIONS: CATEGORIES ──────────────────────────────────────────────────
  const handleSyncCategories = async () => {
    if (!confirm('This will sync all 36 Master Categories to Firestore so they can be managed dynamically. Proceed?')) return;
    setSyncingCategories(true);
    try {
      const res = await syncMasterCategoriesToFirestore();
      setToast(`Successfully synced ${res.count} Master Categories to Firestore Live!`);
      // Reload categories
      const catSnap = await getDocs(collection(db, 'categories'));
      if (!catSnap.empty) {
        const items = catSnap.docs.map(d => ({ id: d.id, ...d.data() } as CategoryItem));
        setCategoriesList(items);
      }
    } catch (err: any) {
      alert('Failed to sync categories: ' + err.message);
    } finally {
      setSyncingCategories(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatForm.name_en.trim()) return;
    const catId = newCatForm.id.trim().toLowerCase().replace(/[^a-z0-9]/g, '_') || newCatForm.name_en.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
    const subcats = newCatForm.subcategories
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => ({
        id: s.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        name_en: s,
        name_te: s,
      }));
    const newCategory: CategoryItem = {
      id: catId,
      name_en: newCatForm.name_en.trim(),
      name_te: newCatForm.name_te.trim() || newCatForm.name_en.trim(),
      icon: newCatForm.icon || 'Tag',
      color: newCatForm.color || '#2563EB',
      bgLight: '#EFF6FF',
      subcategories: subcats,
    };
    try {
      await saveCategoryToFirestore(newCategory);
      setCategoriesList(prev => [...prev.filter(c => c.id !== catId), newCategory]);
      setShowAddCatModal(false);
      setNewCatForm({ id: '', name_en: '', name_te: '', icon: 'Tag', color: '#2563EB', subcategories: '' });
      setToast(`Category "${newCategory.name_en}" saved to Firestore!`);
    } catch (err: any) {
      alert('Error creating category: ' + err.message);
    }
  };

  const handleAddSubcategory = async (catId: string) => {
    if (!newSubcatName.trim()) return;
    const targetCat = categoriesList.find(c => c.id === catId);
    if (!targetCat) return;
    const newSub = {
      id: newSubcatName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_'),
      name_en: newSubcatName.trim(),
      name_te: newSubcatNameTe.trim() || newSubcatName.trim(),
    };
    const updatedSubcats = [...(targetCat.subcategories || []), newSub];
    const updatedCat: CategoryItem = {
      ...targetCat,
      subcategories: updatedSubcats,
    };
    try {
      await saveCategoryToFirestore(updatedCat);
      setCategoriesList(prev => prev.map(c => c.id === catId ? updatedCat : c));
      setShowAddSubcatModal(null);
      setNewSubcatName('');
      setNewSubcatNameTe('');
      setToast(`Subcategory "${newSub.name_en}" added to ${targetCat.name_en}!`);
    } catch (err: any) {
      alert('Error adding subcategory: ' + err.message);
    }
  };

  const handleDeleteCategory = async (catId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the category "${name}" from Firestore?`)) return;
    try {
      await deleteCategoryFromFirestore(catId);
      setCategoriesList(prev => prev.filter(c => c.id !== catId));
      setToast(`Category "${name}" deleted from Firestore.`);
    } catch (err: any) {
      alert('Error deleting category: ' + err.message);
    }
  };

  // ─── ACTIONS: BUSINESSES ───────────────────────────────────────────────────
  const updateBusinessStatus = async (id: string, status: 'published' | 'pending_approval' | 'suspended') => {
    try {
      await updateDoc(doc(db, 'businesses', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction('verify_business', 'businesses', id, `Updated business status to ${status}`);
      setBusinesses((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      setToast(`Business status updated to ${status.toUpperCase()}`);
    } catch (err) {
      alert('Error updating business: ' + err);
    }
  };

  const toggleBusinessTier = async (id: string, currentTier?: string) => {
    const newTier: 'free' | 'featured' = currentTier === 'featured' ? 'free' : 'featured';
    const patch: Record<string, any> =
      newTier === 'free'
        ? { tier: 'free', planId: 'biz_free', verificationBadge: 'none', updatedAt: serverTimestamp() }
        : { tier: 'featured', planId: 'biz_premium', verificationBadge: 'verified_business', updatedAt: serverTimestamp() };
    try {
      await updateDoc(doc(db, 'businesses', id), patch);
      await logAdminAction('update_tier', 'businesses', id, `Set business tier to ${newTier}`);
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, tier: newTier, planId: patch.planId, verificationBadge: patch.verificationBadge }
            : b
        )
      );
      setToast(`Business tier set to ${newTier.toUpperCase()}`);
    } catch (err) {
      alert('Error updating tier: ' + err);
    }
  };

  // ─── ACTIONS: PROFESSIONALS ────────────────────────────────────────────────
  const updateProfessionalStatus = async (id: string, status: 'active' | 'pending' | 'suspended') => {
    try {
      await updateDoc(doc(db, 'professionals', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction('verify_business', 'professionals', id, `Updated professional status to ${status}`);
      setProfessionals((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      setToast(`Professional status set to ${status.toUpperCase()}`);
    } catch (err) {
      alert('Error updating professional: ' + err);
    }
  };

  // ─── ACTIONS: DELETE WITH PHONE UNLINKING ───────────────────────────────────
  const executeDelete = async () => {
    if (!deleteConfirmModal) return;
    const { type, id, phone } = deleteConfirmModal;

    try {
      if (type === 'business') {
        const [revSnap, promoSnap, marketSnap, leadsSnap] = await Promise.allSettled([
          getDocs(query(collection(db, 'businesses', id, 'reviews'), limit(200))),
          getDocs(query(collection(db, 'promotions'), where('businessId', '==', id), limit(100))),
          getDocs(query(collection(db, 'marketplace'), where('businessId', '==', id), limit(100))),
          getDocs(query(collection(db, 'leads'), where('targetId', '==', id), limit(200))),
        ]);
        const childDeletes: Promise<void>[] = [];
        if (revSnap.status === 'fulfilled') revSnap.value.docs.forEach((d) => childDeletes.push(deleteDoc(d.ref)));
        if (promoSnap.status === 'fulfilled') promoSnap.value.docs.forEach((d) => childDeletes.push(deleteDoc(d.ref)));
        if (marketSnap.status === 'fulfilled') marketSnap.value.docs.forEach((d) => childDeletes.push(deleteDoc(d.ref)));
        if (leadsSnap.status === 'fulfilled') leadsSnap.value.docs.forEach((d) => childDeletes.push(deleteDoc(d.ref)));
        if (childDeletes.length > 0) await Promise.allSettled(childDeletes);
        await deleteDoc(doc(db, 'businesses', id));
        setBusinesses((prev) => prev.filter((b) => b.id !== id));
      } else if (type === 'professional') {
        const [revSnap, promoBizSnap, promoProSnap, marketSnap, leadsSnap] = await Promise.allSettled([
          getDocs(query(collection(db, 'professionals', id, 'reviews'), limit(200))),
          getDocs(query(collection(db, 'promotions'), where('businessId', '==', id), limit(100))),
          getDocs(query(collection(db, 'promotions'), where('professionalId', '==', id), limit(100))),
          getDocs(query(collection(db, 'marketplace'), where('proId', '==', id), limit(100))),
          getDocs(query(collection(db, 'leads'), where('targetId', '==', id), limit(200))),
        ]);
        const childDeletes: Promise<void>[] = [];
        const seenPaths = new Set<string>();
        for (const res of [revSnap, promoBizSnap, promoProSnap, marketSnap, leadsSnap]) {
          if (res.status === 'fulfilled') {
            res.value.docs.forEach((d) => {
              if (!seenPaths.has(d.ref.path)) {
                seenPaths.add(d.ref.path);
                childDeletes.push(deleteDoc(d.ref));
              }
            });
          }
        }
        if (childDeletes.length > 0) await Promise.allSettled(childDeletes);
        await deleteDoc(doc(db, 'professionals', id));
        setProfessionals((prev) => prev.filter((p) => p.id !== id));
      } else if (type === 'place') {
        await Promise.allSettled([
          deleteDoc(doc(db, 'places', id)),
          deleteDoc(doc(db, 'places_of_worship', id)),
        ]);
        setPlaces((prev) => prev.filter((p) => p.id !== id));
        setWorshipPlaces((prev) => prev.filter((p) => p.id !== id));
      }

      // Automatically release phone in registered_phones index so merchant can re-register if needed
      if (phone) {
        const cleaned = phone.replace(/\D/g, '').slice(-10);
        if (cleaned.length === 10) {
          await Promise.allSettled([
            deleteDoc(doc(db, 'registered_phones', `+91${cleaned}`)),
            deleteDoc(doc(db, 'registered_phones', cleaned)),
          ]);
        }
      }

      await logAdminAction('delete', type, id, `Deleted ${type} record`, deleteConfirmModal.title);
      setToast(`Record deleted successfully.`);
      setDeleteConfirmModal(null);
    } catch (err) {
      alert('Delete failed: ' + err);
    }
  };

  // ─── ACTIONS: MANUAL SUBSCRIPTION GRANT / UPGRADE ────────────────────────
  const executeManualSubscription = async () => {
    if (!manualSubModal) return;
    setGrantingSub(true);
    const { entityType, entityId, entityName, phone } = manualSubModal;
    const targetColl = entityType === 'business' ? 'businesses' : 'professionals';
    const isTopPlan = subPlanChoice === 'premium' || subPlanChoice === 'elite';
    const amount = entityType === 'business' ? (isTopPlan ? 999 : 399) : (isTopPlan ? 499 : 199);
    const grantPaymentId = `admin_grant_${Date.now()}`;

    try {
      // 1. Read existing listing once (for expiry stacking & partner code)
      const entityRef = doc(db, targetColl, entityId);
      const existingSnap = await getDoc(entityRef);
      const entityData = existingSnap.exists() ? existingSnap.data() : {};
      const existingExpRaw = entityData?.planExpiresAt || null;
      const existingExpMs = existingExpRaw ? new Date(existingExpRaw).getTime() : 0;
      const baseMs = Number.isFinite(existingExpMs) && existingExpMs > Date.now() ? existingExpMs : Date.now();
      const expiryDate = new Date(baseMs + subExpiryDays * 86400000).toISOString().split('T')[0];

      const canonicalPlanId =
        entityType === 'business'
          ? isTopPlan ? 'biz_premium' : 'biz_standard'
          : isTopPlan ? 'pro_premium' : 'pro_standard';

      await updateDoc(entityRef, {
        tier: isTopPlan ? 'featured' : 'standard',
        planId: canonicalPlanId,
        paymentStatus: 'paid',
        status: entityType === 'business' ? 'published' : 'active',
        ...(entityType === 'business'
          ? { verificationBadge: 'verified_business' }
          : { verifiedProfessional: true }),
        planExpiresAt: expiryDate,
        updatedAt: serverTimestamp(),
      });

      // 1b. Credit referring partner using consistent grantPaymentId (no redundant getDoc)
      try {
        const pCode = entityData?.partnerCode;
        const creditedOrders: string[] = Array.isArray(entityData?.creditedOrderIds) ? entityData.creditedOrderIds : [];
        if (pCode && !creditedOrders.includes(grantPaymentId)) {
          const partQuery = query(collection(db, 'partners'), where('partnerCode', '==', pCode.toUpperCase()), limit(1));
          const partSnap = await getDocs(partQuery);
          if (!partSnap.empty) {
            const partnerDoc = partSnap.docs[0];
            const isRenewal = creditedOrders.length > 0 || !!entityData?.partnerCommissionCredited;
            const isStd = subPlanChoice === 'standard';
            // Strictly one-time initial onboarding commission only (matches Cashfree verify/webhook policy)
            const commissionAmt = isRenewal
              ? 0
              : entityType === 'business'
              ? (isStd ? 100 : 250)
              : (isStd ? 50 : 150);
            if (commissionAmt > 0) {
              await updateDoc(doc(db, 'partners', partnerDoc.id), {
                pendingCommission: increment(commissionAmt),
                onboardedCount: increment(1),
                updatedAt: new Date().toISOString(),
              });
              await setDoc(doc(db, 'partner_ledger', grantPaymentId), {
                partnerUid: partnerDoc.id,
                partnerCode: pCode.toUpperCase(),
                entityType,
                entityId,
                entityName,
                commissionType: 'initial',
                commissionAmount: commissionAmt,
                orderId: subPaymentRef || 'ADMIN_MANUAL',
                paymentId: grantPaymentId,
                status: 'pending_payout',
                createdAt: serverTimestamp(),
              });
              await updateDoc(entityRef, {
                partnerCommissionCredited: true,
                creditedOrderIds: [...creditedOrders, grantPaymentId],
              });
            }
          }
        }
      } catch (partnerErr) {
        console.warn('Admin grant partner commission warning:', partnerErr);
      }

      // 2. Add idempotent entry to subscriptions revenue ledger
      await setDoc(doc(db, 'subscriptions', grantPaymentId), {
        entityId,
        entityName,
        entityType,
        planId: subPlanChoice,
        planName: isTopPlan ? 'Premium Featured (1 Year)' : 'Standard Listing (6 Months)',
        amount,
        currency: 'INR',
        gateway: 'manual',
        isRenewal: Boolean(entityData?.partnerCommissionCredited || (Array.isArray(entityData?.creditedOrderIds) && entityData.creditedOrderIds.length > 0)),
        startDate: new Date().toISOString().split('T')[0],
        expiresAt: expiryDate,
        paymentId: grantPaymentId,
        transactionId: subPaymentRef || grantPaymentId,
        orderId: subPaymentRef || 'ADMIN_MANUAL',
        status: 'active',
        customerPhone: phone || '',
        userPhone: phone || '',
        createdAt: serverTimestamp(),
      });

      // 3. Log audit event & update local state optimistically
      await logAdminAction(
        'manual_subscription_grant',
        targetColl,
        entityId,
        `Granted ${subPlanChoice} subscription until ${expiryDate} (Ref: ${subPaymentRef})`,
        entityName
      );

      if (entityType === 'business') {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === entityId
              ? { ...b, tier: isTopPlan ? 'featured' : 'standard', paymentStatus: 'paid', status: 'published', planExpiresAt: expiryDate }
              : b
          )
        );
      } else {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === entityId
              ? { ...p, tier: isTopPlan ? 'featured' : 'standard', paymentStatus: 'paid', status: 'active', planExpiresAt: expiryDate, verifiedProfessional: true }
              : p
          )
        );
      }

      setToast(`Subscription successfully granted to "${entityName}" until ${expiryDate}!`);
      setManualSubModal(null);
    } catch (err: any) {
      alert('Failed to grant subscription: ' + (err.message || err));
    } finally {
      setGrantingSub(false);
    }
  };

  // ─── ACTIONS: SAVE / EDIT PLACE ────────────────────────────────────────────
  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeForm.name_en || !placeForm.address) {
      alert('Please enter Name and Address');
      return;
    }

    const photosList = placeForm.photos
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    // Auto-extract lat/lng from pasted Google Maps share link if present
    let parsedLat = Number(placeForm.latitude) || 15.8281;
    let parsedLng = Number(placeForm.longitude) || 78.0373;
    const rawMapUrl = (placeForm.mapUrl || '').trim();
    if (rawMapUrl) {
      const coordMatch = rawMapUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || rawMapUrl.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (coordMatch) {
        parsedLat = parseFloat(coordMatch[1]);
        parsedLng = parseFloat(coordMatch[2]);
      }
    }

    const placeData = {
      type: placeForm.type,
      name_en: placeForm.name_en,
      name_te: placeForm.name_te || placeForm.name_en,
      description_en: placeForm.description_en,
      description_te: placeForm.description_te || placeForm.description_en,
      address: placeForm.address,
      timings: placeForm.timings,
      entryFee: placeForm.entryFee,
      bestTimeToVisit: placeForm.bestTimeToVisit,
      dressCodeRules: placeForm.dressCodeRules,
      photos: photosList.length > 0 ? photosList : ['https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800'],
      mapUrl: rawMapUrl,
      latitude: parsedLat,
      longitude: parsedLng,
      isPromoted: Boolean(placeForm.isPromoted),
      updatedAt: serverTimestamp(),
    };

    const targetCollection =
      ['temple', 'church', 'masjid'].includes(placeForm.type) ? 'places_of_worship' : 'places';

    try {
      if (editingPlace) {
        const oldCollection =
          ['temple', 'church', 'masjid'].includes(editingPlace.type) ? 'places_of_worship' : 'places';
        if (oldCollection !== targetCollection) {
          // Type switched across collections: move cleanly without leaving a duplicate
          await addDoc(collection(db, targetCollection), {
            ...placeData,
            createdAt: serverTimestamp(),
          });
          await deleteDoc(doc(db, oldCollection, editingPlace.id)).catch(() => {});
          setToast(`Place moved to ${targetCollection === 'places_of_worship' ? 'Places of Worship' : 'Tourist Places'} cleanly.`);
        } else {
          await updateDoc(doc(db, targetCollection, editingPlace.id), placeData);
          setToast('Place updated successfully.');
        }
      } else {
        await addDoc(collection(db, targetCollection), {
          ...placeData,
          createdAt: serverTimestamp(),
        });
        setToast('New Place added successfully.');
      }
      setShowPlaceModal(false);
      setEditingPlace(null);
      loadData();
    } catch (err) {
      alert('Failed to save place: ' + err);
    }
  };

  // ─── ACTIONS: BROADCAST NOTIFICATIONS ──────────────────────────────────────
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notificationForm.title.trim() || !notificationForm.body.trim()) {
      alert('Please enter notification title and message body.');
      return;
    }
    setSendingNotification(true);
    try {
      await sendBroadcastNotification({
        title: notificationForm.title.trim(),
        body: notificationForm.body.trim(),
        category: notificationForm.category,
        targetAudience: notificationForm.targetAudience,
        actionUrl: notificationForm.actionUrl.trim() || '/offers',
        imageUrl: notificationForm.imageUrl.trim() || '',
        senderName: 'Kurnool One Admin',
        status: 'sent',
      });

      // Deliver real mobile push notifications via Expo Push API
      let pushNote = '';
      try {
        const idToken = await auth.currentUser?.getIdToken();
        if (idToken) {
          const pushRes = await fetch('/api/notifications/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              title: notificationForm.title.trim(),
              body: notificationForm.body.trim(),
              targetScreen: (() => {
                const raw = (notificationForm.actionUrl || '').trim().toLowerCase();
                if (!raw || raw === '/') return 'Home';
                if (raw.includes('offer')) return 'Offers';
                if (raw.includes('news')) return 'News';
                if (raw.includes('explore')) return 'Explore';
                if (raw.includes('rent')) return 'HouseRent';
                if (raw.includes('directory')) return 'Directory';
                return notificationForm.actionUrl.trim().replace(/^\//, '') || 'Home';
              })(),
              targetAudience: notificationForm.targetAudience || 'all',
              imageUrl: notificationForm.imageUrl.trim() || '',
            }),
          });
          const pushData = await pushRes.json();
          if (pushRes.ok && pushData.success) {
            pushNote = pushData.sentCount > 0
              ? ` (Delivered push to ${pushData.sentCount} mobile devices!)`
              : ' (Saved in-app; 0 registered push tokens yet)';
          }
        }
      } catch (pushErr) {
        console.warn('Expo push delivery warning:', pushErr);
      }

      await logAdminAction('broadcast_push', 'notification', 'broadcast', `Push: ${notificationForm.title.trim()}${pushNote}`, notificationForm.title.trim());
      setToast(`Announcement published!${pushNote}`);
      setNotificationForm({
        title: '',
        body: '',
        category: 'general',
        targetAudience: 'all',
        actionUrl: '/offers',
        imageUrl: '',
      });
      cursorsRef.current.notifications = null;
      await Promise.all([loadTabData('notifications', false), loadOverviewCounts()]);
    } catch (err: any) {
      alert('Failed to send notification: ' + (err?.message || err));
    } finally {
      setSendingNotification(false);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    if (!confirm('Are you sure you want to delete this broadcast notification?')) return;
    try {
      await deleteBroadcastNotification(id);
      setNotificationsList(prev => prev.filter(n => n.id !== id));
      setToast('Notification removed from broadcast history.');
    } catch (err: any) {
      alert('Failed to delete notification: ' + (err?.message || err));
    }
  };


  const getExpiryDaysLeft = (planExpiresAt?: string): number | null => {
    if (!planExpiresAt) return null;
    const ms = new Date(`${planExpiresAt}T23:59:59`).getTime();
    if (!Number.isFinite(ms)) return null;
    return Math.ceil((ms - Date.now()) / (1000 * 60 * 60 * 24));
  };

  // ─── FILTERED BUSINESSES ───────────────────────────────────────────────────
  const filteredBusinesses = useMemo(() => {
    const list = businesses.filter((b) => {
      const resolvedEmail = resolveOwnerEmail(b as any);
      const matchesSearch =
        !searchQuery ||
        b.name_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.phone?.includes(searchQuery) ||
        b.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resolvedEmail.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || b.categoryId === categoryFilter;
      const days = getExpiryDaysLeft(b.planExpiresAt);
      const isPaid = b.paymentStatus === 'paid' || b.tier === 'standard' || b.tier === 'featured' || b.tier === 'premium';
      const matchesExpiry =
        expiryFilter === 'all' ||
        (expiryFilter === 'expired' && days !== null && days < 0) ||
        (expiryFilter === 'expiring_7' && days !== null && days >= 0 && days <= 7) ||
        (expiryFilter === 'expiring_30' && days !== null && days >= 0 && days <= 30) ||
        (expiryFilter === 'paid' && isPaid && (days === null || days >= 0)) ||
        (expiryFilter === 'free' && !isPaid);
      return matchesSearch && matchesStatus && matchesCategory && matchesExpiry;
    });
    if (expirySort === 'default') return list;
    return [...list].sort((a, b) => {
      if (expirySort === 'expiry_soonest') return (a.planExpiresAt || '9999-12-31').localeCompare(b.planExpiresAt || '9999-12-31');
      if (expirySort === 'expiry_latest') return (b.planExpiresAt || '0000-01-01').localeCompare(a.planExpiresAt || '0000-01-01');
      if (expirySort === 'expired_first') return (getExpiryDaysLeft(a.planExpiresAt) ?? 99999) - (getExpiryDaysLeft(b.planExpiresAt) ?? 99999);
      return 0;
    });
  }, [businesses, searchQuery, statusFilter, categoryFilter, expiryFilter, expirySort, resolveOwnerEmail]);

  // ─── FILTERED PROFESSIONALS ────────────────────────────────────────────────
  const filteredPros = useMemo(() => {
    const list = professionals.filter((p) => {
      const resolvedEmail = resolveOwnerEmail(p as any);
      const matchesSearch =
        !searchQuery ||
        p.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.phone?.includes(searchQuery) ||
        p.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resolvedEmail.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
      const days = getExpiryDaysLeft(p.planExpiresAt);
      const isPaid = p.paymentStatus === 'paid' || p.tier === 'standard' || p.tier === 'featured' || p.tier === 'premium';
      const matchesExpiry =
        expiryFilter === 'all' ||
        (expiryFilter === 'expired' && days !== null && days < 0) ||
        (expiryFilter === 'expiring_7' && days !== null && days >= 0 && days <= 7) ||
        (expiryFilter === 'expiring_30' && days !== null && days >= 0 && days <= 30) ||
        (expiryFilter === 'paid' && isPaid && (days === null || days >= 0)) ||
        (expiryFilter === 'free' && !isPaid);
      return matchesSearch && matchesStatus && matchesCategory && matchesExpiry;
    });
    if (expirySort === 'default') return list;
    return [...list].sort((a, b) => {
      if (expirySort === 'expiry_soonest') return (a.planExpiresAt || '9999-12-31').localeCompare(b.planExpiresAt || '9999-12-31');
      if (expirySort === 'expiry_latest') return (b.planExpiresAt || '0000-01-01').localeCompare(a.planExpiresAt || '0000-01-01');
      if (expirySort === 'expired_first') return (getExpiryDaysLeft(a.planExpiresAt) ?? 99999) - (getExpiryDaysLeft(b.planExpiresAt) ?? 99999);
      return 0;
    });
  }, [professionals, searchQuery, statusFilter, categoryFilter, expiryFilter, expirySort, resolveOwnerEmail]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return registeredUsers;
    const q = searchQuery.toLowerCase();
    return registeredUsers.filter(
      (u) =>
        (u.phone || '').toLowerCase().includes(q) ||
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.activationCode || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
    );
  }, [registeredUsers, searchQuery]);

  const filteredSubscriptions = useMemo(() => {
    if (!searchQuery.trim()) return subscriptionsList;
    const q = searchQuery.toLowerCase();
    return subscriptionsList.filter(
      (s) =>
        (s.entityName || '').toLowerCase().includes(q) ||
        (s.transactionId || '').toLowerCase().includes(q) ||
        (s.userEmail || '').toLowerCase().includes(q) ||
        (s.planName || '').toLowerCase().includes(q)
    );
  }, [subscriptionsList, searchQuery]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((l: any) => {
      if (leadActionFilter === 'contact' && l.actionType !== 'call' && l.actionType !== 'whatsapp') {
        return false;
      }
      if (leadActionFilter === 'view' && l.actionType !== 'view' && l.actionType !== 'quote') {
        return false;
      }
      if (!q) return true;
      return (
        (l.citizenName || '').toLowerCase().includes(q) ||
        (l.citizenPhone || '').toLowerCase().includes(q) ||
        (l.targetName || l.targetTitle || '').toLowerCase().includes(q) ||
        (l.citizenArea || '').toLowerCase().includes(q)
      );
    });
  }, [leads, leadActionFilter, leadSearch]);

  const filteredBazaar = useMemo(() => {
    return marketplaceList.filter((item: any) => {
      if (bazaarSellerFilter === 'business') return item.sourceType === 'business' || !!item.businessName;
      if (bazaarSellerFilter === 'professional') return item.sourceType === 'professional' || !!item.proName;
      if (bazaarSellerFilter === 'citizen') return (!item.sourceType || item.sourceType === 'user') && !item.businessName && !item.proName;
      return true;
    });
  }, [marketplaceList, bazaarSellerFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (logFilterAction !== 'all' && l.action !== logFilterAction) return false;
      if (!q) return true;
      return (
        l.adminEmail?.toLowerCase().includes(q) ||
        l.action?.toLowerCase().includes(q) ||
        l.targetType?.toLowerCase().includes(q) ||
        l.targetName?.toLowerCase().includes(q) ||
        l.details?.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, logFilterAction, searchQuery]);

  // ─── LOGIN SCREEN (WHEN NOT AUTHENTICATED) ──────────────────────────────────
  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-white p-1.5 border border-slate-700 flex items-center justify-center mx-auto shadow-lg overflow-hidden">
              <img src="/logo.png" alt="Kurnool One" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Kurnool One Control Console
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Dedicated Administrator & City Management Platform
              </p>
            </div>
          </div>

          {loginError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminEmailLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Enter authorized admin email..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-950/80 border border-slate-700 rounded-xl text-white text-xs outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter your admin password..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-950/80 border border-slate-700 rounded-xl text-white text-xs outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-600/30 transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Log In to Admin Console</span>
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-800 w-full" />
            <span className="bg-slate-900 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">or</span>
            <div className="border-t border-slate-800 w-full" />
          </div>

          <button
            type="button"
            onClick={handleGoogleAdminLogin}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Continue with Google (Authorized Admins)</span>
          </button>

          <div className="pt-4 border-t border-slate-800/80 text-center">
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-slate-200 transition font-medium inline-flex items-center gap-1.5"
            >
              <span>← Return to Public Website</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── AUTHENTICATED DEDICATED ADMIN CONSOLE ──────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* ─── TOAST NOTIFICATION ────────────────────────────────────────────── */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-[80] bg-blue-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-black animate-slide-in">
          <Sparkles className="w-4 h-4 text-blue-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── SIDEBAR ───────────────────────────────────────────────────────── */}
      <aside className="w-full lg:w-72 bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col shrink-0">
        {/* Brand Bar */}
        <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-md overflow-hidden shrink-0">
              <img src="/logo.png" alt="Kurnool One" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="block text-sm font-black text-white tracking-wide">
                KURNOOL ONE
              </span>
              <span className="block text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                Admin Console
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden px-3 py-1.5 text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition flex items-center gap-1.5 text-xs font-bold"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 text-red-400" /> : <Menu className="w-4 h-4 text-blue-400" />}
              <span>{mobileMenuOpen ? 'Close' : 'Tabs'}</span>
            </button>
            <button
              onClick={handleAdminLogout}
              title="Lock & Exit"
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs - Collapsible on Mobile */}
        <nav className={`p-4 space-y-4 flex-1 overflow-y-auto ${mobileMenuOpen ? 'block' : 'hidden lg:block'}`}>
          <button
            onClick={() => selectTab('overview')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <TrendingUp className="w-4 h-4" />
              <span>Overview & Analytics</span>
            </div>
          </button>

          {/* ─── WORKSPACE 1: DIRECTORY & PROVIDERS ─── */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
              Directory & Providers
            </div>

            {/* Businesses */}
            <button
              onClick={() => {
                selectTab('businesses');
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'businesses'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-blue-400" />
                <span>Businesses</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {overviewCounts.businesses ?? businesses.length}
              </span>
            </button>

            {/* Professionals */}
            <button
              onClick={() => {
                selectTab('professionals');
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'professionals'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Professionals</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {overviewCounts.professionals ?? professionals.length}
              </span>
            </button>

            {/* Platform Customer Leads */}
            <button
              onClick={() => {
                selectTab('leads');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <PhoneCall className="w-4 h-4 text-emerald-400" />
                <span>Customer Leads</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800/60 font-mono font-bold">
                {overviewCounts.leads ?? leads.length}
              </span>
            </button>
          </div>

          {/* ─── WORKSPACE 2: CLASSIFIEDS & SERVICES ─── */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
              Local Market
            </div>

            {/* Hot Deals & Offers */}
            <button
              onClick={() => {
                selectTab('hot_deals');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'hot_deals'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Flame className="w-4 h-4 text-rose-500" />
                <span>Hot Deals & Offers</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono font-bold">
                {overviewCounts.hot_deals ?? offersList.length}
              </span>
            </button>

            {/* Marketplace Classifieds */}
            <button
              onClick={() => {
                selectTab('marketplace');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'marketplace'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span>Local Market</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                {overviewCounts.marketplace ?? marketplaceList.length}
              </span>
            </button>

            {/* House Rentals */}
            <button
              onClick={() => {
                selectTab('house_rentals');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'house_rentals'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Home className="w-4 h-4 text-teal-400" />
                <span>House Rentals (To-Let)</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                {overviewCounts.house_rentals ?? rentalsList.length}
              </span>
            </button>

          </div>

          {/* ─── WORKSPACE 3: BROADCAST & COMMUNITY ─── */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
              Broadcast & Community
            </div>

            {/* Push Notifications */}
            <button
              onClick={() => {
                selectTab('notifications');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'notifications'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-orange-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-amber-400" />
                <span>Push Notifications</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                {notificationsList.length}
              </span>
            </button>

            {/* City News & Submissions */}
            <button
              onClick={() => {
                selectTab('news');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'news'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Megaphone className="w-4 h-4 text-blue-400" />
                <span>City News</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono font-bold">
                {newsList.filter(n => n.status === 'pending_approval').length > 0 ? `${newsList.filter(n => n.status === 'pending_approval').length} Pending` : newsList.length}
              </span>
            </button>

            {/* Tourist Places & Forts */}
            <button
              onClick={() => {
                selectTab('places');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'places'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Landmark className="w-4 h-4 text-yellow-400" />
                <span>Tourist Attractions</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {overviewCounts.places ?? places.length}
              </span>
            </button>

            {/* Places of Worship */}
            <button
              onClick={() => {
                selectTab('worship');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'worship'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Church className="w-4 h-4 text-cyan-400" />
                <span>Places of Worship</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {overviewCounts.worship ?? worshipPlaces.length}
              </span>
            </button>

            {/* Reported Content & Moderation */}
            <button
              onClick={() => {
                selectTab('reported_content');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'reported_content'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Flag className="w-4 h-4 text-amber-500" />
                <span>Moderation Reports</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                {overviewCounts.reported_content ?? reportsList.length}
              </span>
            </button>
          </div>

          {/* ─── WORKSPACE 4: FINANCE & ACCOUNTS ─── */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
              Finance & Accounts
            </div>

            {/* Subscriptions & Revenue Ledger */}
            <button
              onClick={() => {
                selectTab('subscriptions');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'subscriptions'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <span>Subscriptions & Ledger</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                {overviewCounts.subscriptions ?? subscriptionsList.length}
              </span>
            </button>

            {/* Kurnool One Partners & Payouts */}
            <button
              onClick={() => {
                selectTab('partners');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'partners'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Partner Payouts</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono font-bold">
                {overviewCounts.partners ?? partnersList.length}
              </span>
            </button>

            {/* Registered Users & Activation Codes */}
            <button
              onClick={() => {
                selectTab('users');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>All Users & Logins</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                {registeredUsers.length}
              </span>
            </button>

            {/* Account Deletion Requests (DPDP & Google Play Compliance) */}
            <button
              onClick={() => {
                selectTab('deletion_requests');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'deletion_requests'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>Deletion Requests</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono font-bold">
                {deletionRequestsList.filter((r) => r.status !== 'completed').length}
              </span>
            </button>

            {/* Activity Logs (Audit Trail) */}
            <button
              onClick={() => {
                selectTab('activity_logs');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'activity_logs'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Action Audit Logs</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono font-bold">
                {auditLogs.length}
              </span>
            </button>
          </div>
        </nav>


        {/* Footer info in sidebar */}
        <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>Database</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Firestore Live
            </span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              target="_blank"
              className="text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>View Live Website</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </aside>

      {/* ─── MAIN CONTENT VIEWPORT ─────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {dataError && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center justify-between gap-3">
            <span>⚠️ {dataError}</span>
            <button
              type="button"
              onClick={() => {
                setDataError(null);
                loadData();
              }}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black shrink-0"
            >
              Retry
            </button>
          </div>
        )}
        {/* Top Header */}
        <header className="p-6 bg-slate-900/60 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-white capitalize tracking-tight flex items-center gap-2">
              {activeTab === 'overview' && 'System Dashboard & Metrics'}
              {activeTab === 'users' && 'Registered Users & Activation Codes'}
              {activeTab === 'businesses' && 'Businesses Management'}
              {activeTab === 'professionals' && 'Skilled Professionals Directory'}
              {activeTab === 'hot_deals' && 'City Offers & Deals (Business & Pro Promotions)'}
              {activeTab === 'reported_content' && 'Reported Content & Community Moderation'}
              {activeTab === 'places' && 'Tourist Attractions & Heritage Places'}
              {activeTab === 'leads' && 'Platform Customer Leads & Inquiries'}
              {activeTab === 'categories' && 'Dynamic Category & Subcategory Taxonomy'}
              {activeTab === 'worship' && 'Places of Worship (Temples, Masjids, Churches)'}
              {activeTab === 'notifications' && 'In-App & Web Announcements'}
              {activeTab === 'news' && 'Kurnool City News & Local Updates'}
              {activeTab === 'house_rentals' && 'Rent Houses Listings'}
              {activeTab === 'marketplace' && 'Local Market Listings'}
              {activeTab === 'partners' && 'Field Partners & Commission Payouts'}
              {activeTab === 'subscriptions' && 'Subscriptions & Revenue Ledger'}
              {activeTab === 'deletion_requests' && 'Account Deletion Requests (DPDP & Play Compliance)'}
              {activeTab === 'activity_logs' && 'Admin Audit & Activity Logs'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeTab === 'notifications'
                ? 'Publish live in-app & website bell announcements visible to all Kurnool One visitors.'
                : activeTab === 'hot_deals'
                ? 'Moderate and feature live promotions posted exclusively by registered Businesses and Skilled Professionals.'
                : activeTab === 'reported_content'
                ? 'Review user-flagged listings, community posts, and reports requiring administrator moderation.'
                : 'Enterprise management portal for Kurnool One database and real-time app content.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadData}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700/80 transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* ─── TAB 1: OVERVIEW & ANALYTICS ─────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* User, App Install & Platform Statistics (getCountFromServer — ultra low Firebase cost) */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                  Users, App Installations &amp; Platform Overview
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-900 border border-blue-500/30">
                    <span className="block text-[11px] font-bold text-blue-400">App Installations</span>
                    <span className="text-3xl font-black text-white mt-1 block">
                      {overviewCounts.app_installs ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block">Unique Android/iOS installs</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <span className="block text-[11px] font-bold text-slate-400">Registered Users</span>
                    <span className="text-3xl font-black text-white mt-1 block">
                      {overviewCounts.users ?? 0}
                    </span>
                    <span className="text-[10px] text-emerald-400 mt-1 block">Signed-up accounts</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <span className="block text-[11px] font-bold text-slate-400">Subscriptions</span>
                    <span className="text-3xl font-black text-amber-400 mt-1 block">
                      {overviewCounts.subscriptions ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block">Partners: {overviewCounts.partners ?? 0}</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <span className="block text-[11px] font-bold text-slate-400">Moderation Queue</span>
                    <span className="text-3xl font-black text-rose-400 mt-1 block">
                      {(overviewCounts.reported_content ?? 0) + (overviewCounts.deletion_requests ?? 0)}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {overviewCounts.reported_content ?? 0} reports • {overviewCounts.deletion_requests ?? 0} deletions
                    </span>
                  </div>
                </div>
              </div>

              {/* Stat Cards (Powered by lightweight getCountFromServer aggregations) */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Total Businesses</span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {overviewCounts.businesses ?? businesses.length}
                  </span>
                  <span className="text-[10px] text-blue-400 font-medium mt-1 block">
                    Commercial listings
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Skilled Pros</span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {overviewCounts.professionals ?? professionals.length}
                  </span>
                  <span className="text-[10px] text-teal-400 font-medium mt-1 block">
                    Personal profiles
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Tourist Places</span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {overviewCounts.places ?? places.length}
                  </span>
                  <span className="text-[10px] text-purple-400 font-medium mt-1 block">
                    Forts, Caves, Parks
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Places of Worship</span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {overviewCounts.worship ?? worshipPlaces.length}
                  </span>
                  <span className="text-[10px] text-amber-400 font-medium mt-1 block">
                    Temples, Masjids, Churches
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Customer Leads</span>
                  <span className="text-3xl font-black text-white mt-1 block">{overviewCounts.leads ?? leads.length}</span>
                  <span className="text-[10px] text-emerald-400 font-medium mt-1 block">
                    Citizen inquiries
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-xs font-bold text-slate-400">Categories</span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {MASTER_CATEGORIES.length}
                  </span>
                  <span className="text-[10px] text-indigo-400 font-medium mt-1 block">
                    36 Master + Subcats
                  </span>
                </div>
              </div>

              {/* Quick Actions Panel */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-blue-500/20 text-blue-400">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Manage Heritage Places</h4>
                      <p className="text-xs text-slate-400">Add or edit tourist spots in Kurnool</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('places');
                      setShowPlaceModal(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition"
                  >
                    + Add New Landmark
                  </button>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-amber-500/20 text-amber-400">
                      <Church className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Manage Places of Worship</h4>
                      <p className="text-xs text-slate-400">Temples, Masjids, Churches & Rules</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('worship');
                      setEditingPlace(null);
                      setPlaceForm({
                        type: 'temple',
                        name_en: '',
                        name_te: '',
                        description_en: '',
                        description_te: '',
                        address: '',
                        timings: '06:00 AM - 08:30 PM',
                        entryFee: 'Free',
                        bestTimeToVisit: 'Morning & Evening Aarti',
                        dressCodeRules: 'Traditional Attire Preferred',
                        photos: '',
                        latitude: 15.8281,
                        longitude: 78.0373,
                        isPromoted: false,
                      });
                      setShowPlaceModal(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black transition"
                  >
                    + Add Place of Worship
                  </button>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Broadcast Alerts</h4>
                      <p className="text-xs text-slate-400">Send push notifications to all users</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      selectTab('notifications');
                    }}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black transition cursor-pointer"
                  >
                    + Send Broadcast
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB: USERS & ACTIVATION DIRECTORY ─── */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Registered Users</span>
                  <span className="text-2xl font-black text-white mt-1 block">{registeredUsers.length}</span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Active Accounts</span>
                  <span className="text-2xl font-black text-emerald-400 mt-1 block">
                    {registeredUsers.filter(u => u.status === 'active').length}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Merchants & Pros</span>
                  <span className="text-2xl font-black text-blue-400 mt-1 block">
                    {registeredUsers.filter(u => u.role !== 'user').length}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">Unique Activation Codes</span>
                  <span className="text-2xl font-black text-purple-400 mt-1 block">
                    {registeredUsers.length}
                  </span>
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-white">Registered Mobile Directory & Activation Codes</h3>
                    <p className="text-xs text-slate-400">All citizens, shop owners, and professionals registered on Kurnool One</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Search phone, name, code..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={loadData}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition"
                      title="Refresh"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">User / Phone</th>
                        <th className="py-3 px-4">Activation Code</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Plan & Subscription</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-500">
                            No registered users found yet. Users will stream live when registering via mobile app or web.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.slice(0, getVisibleCount('users')).map((u) => (
                            <tr key={u.id} className="hover:bg-slate-800/40 transition">
                              <td className="py-3 px-4">
                                <span className="font-bold text-white block">{u.fullName}</span>
                                {u.email ? (
                                  <span className="text-[11px] text-blue-400 font-mono block">{u.email}</span>
                                ) : null}
                                <span className="text-[11px] text-slate-400 font-mono">📱 {u.phone?.startsWith('+') ? u.phone : `+91 ${u.phone}`}</span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="px-2.5 py-1 rounded bg-slate-950 border border-purple-500/30 font-mono font-black text-purple-300 text-xs">
                                  {u.activationCode}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  u.role === 'business'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : u.role === 'professional'
                                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                    : 'bg-slate-800 text-slate-300'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="font-medium text-slate-300 block">{u.plan}</span>
                                {u.linkedBusiness && (
                                  <span className="text-[11px] text-blue-400 font-bold block mt-0.5">🏪 {u.linkedBusiness}</span>
                                )}
                                {u.linkedProfessional && (
                                  <span className="text-[11px] text-teal-400 font-bold block mt-0.5">🛠️ {u.linkedProfessional}</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  u.status === 'active'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-red-500/20 text-red-300'
                                }`}>
                                  {u.status === 'active' ? '● Active' : '● Banned'}
                                </span>
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
                {(filteredUsers.length > getVisibleCount('users') || hasMoreServer.users) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('users'), filteredUsers.length)} loaded ({overviewCounts.users ?? filteredUsers.length} total users)
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'users'}
                      onClick={() => loadMoreRows('users')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'users' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── TAB: SUBSCRIPTIONS & REVENUE LEDGER (CASHFREE + EXCEL EXPORT) ─── */}
          {activeTab === 'subscriptions' && <RevenueLedgerPanel />}

          {/* ─── TAB 2: BUSINESSES ───────────────────────────────────────────── */}
          {activeTab === 'businesses' && (
            <div className="space-y-4">
              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by business name, phone, area..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="pending_approval">Pending Approval</option>
                    <option value="suspended">Suspended</option>
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none max-w-xs"
                  >
                    <option value="all">All Categories ({MASTER_CATEGORIES.length})</option>
                    {MASTER_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en}
                      </option>
                    ))}
                  </select>
                  <select
                    value={expiryFilter}
                    onChange={(e) => setExpiryFilter(e.target.value as any)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="all">All Plans / Expiry</option>
                    <option value="expired">Expired Only</option>
                    <option value="expiring_7">Expiring ≤ 7 Days</option>
                    <option value="expiring_30">Expiring ≤ 30 Days</option>
                    <option value="paid">Active Paid</option>
                    <option value="free">Free Basic</option>
                  </select>

                  <select
                    value={expirySort}
                    onChange={(e) => setExpirySort(e.target.value as any)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="default">Sort: Default</option>
                    <option value="expiry_soonest">Expiring Soonest</option>
                    <option value="expiry_latest">Latest Expiry</option>
                    <option value="expired_first">Expired First</option>
                  </select>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Business & Address</th>
                      <th className="p-4">Registered Account / Owner</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Contact</th>
                      <th className="p-4">Plan &amp; Expiry</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {filteredBusinesses.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          No businesses registered yet.
                        </td>
                      </tr>
                    ) : (
                      filteredBusinesses.slice(0, getVisibleCount('businesses')).map((b) => (
                        <tr key={b.id} className="hover:bg-slate-800/40 transition">
                          <td className="p-4 max-w-xs">
                            <span className="block font-bold text-white text-sm">
                              {b.name_en}
                            </span>
                            <span className="block text-[11px] text-slate-400 truncate">
                              {b.name_te || b.address}
                            </span>
                          </td>
                          <td className="p-4">
                            {(() => {
                              const email = resolveOwnerEmail(b as any);
                              const uid = b.ownerUid || (b as any).userId;
                              const acct = uid ? ownerAccountsMap[uid] : undefined;
                              return (
                                <>
                                  <span className={`block font-mono text-xs ${email ? 'text-blue-400' : 'text-slate-400'}`}>
                                    {email || (acct?.phone ? `Phone: ${acct.phone}` : 'No email on account')}
                                  </span>
                                  <span className="block text-[10px] text-slate-500 mt-0.5">
                                    {b.createdAt ? (typeof (b.createdAt as any).toDate === 'function' ? (b.createdAt as any).toDate().toLocaleDateString() : 'Active') : 'Registered'}
                                    {uid ? ` · UID: ${uid.slice(0, 6)}…` : ''}
                                  </span>
                                </>
                              );
                            })()}
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-mono text-[10px]">
                              {b.categoryId || 'General'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="block font-mono text-slate-300">{b.phone}</span>
                            {b.whatsapp && (
                              <span className="block text-[10px] text-emerald-400 font-mono">
                                WA: {b.whatsapp}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            {(() => {
                              const isFeat = b.tier === 'featured' || b.tier === 'premium' || (b.planId as any) === 'biz_premium' || b.planId === 'premium' || b.planId === 'yearly';
                              const isStd = !isFeat && (b.tier === 'standard' || b.paymentStatus === 'paid' || (b.planId as any) === 'biz_standard' || b.planId === 'verified' || b.planId === 'half_yearly');
                              return (
                                <>
                                  <button
                                    onClick={() => toggleBusinessTier(b.id, b.tier)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition block mb-1 ${
                                      isFeat
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                        : isStd
                                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                                    }`}
                                  >
                                    {isFeat ? '👑 Featured' : isStd ? '☑️ Standard' : 'Free Basic'}
                                  </button>
                                  <span className="text-[10px] text-slate-400 font-mono block">
                                    Plan: {b.planId || (isFeat ? 'biz_premium' : isStd ? 'biz_standard' : 'biz_free')} • {(b as any).paid || b.paymentStatus === 'paid' ? '✅ Paid' : 'Free'}
                                  </span>
                                  {b.planExpiresAt && (() => {
                                    const dLeft = getExpiryDaysLeft(b.planExpiresAt);
                                    return (
                                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                        dLeft !== null && dLeft < 0
                                          ? 'bg-rose-500/20 text-rose-300'
                                          : dLeft !== null && dLeft <= 14
                                          ? 'bg-amber-500/20 text-amber-300'
                                          : 'bg-emerald-500/15 text-emerald-300'
                                      }`}>
                                        {dLeft !== null && dLeft < 0
                                          ? `Expired ${Math.abs(dLeft)}d ago (${b.planExpiresAt})`
                                          : `Exp: ${b.planExpiresAt}${dLeft !== null ? ` (${dLeft}d)` : ''}`}
                                      </span>
                                    );
                                  })()}
                                </>
                              );
                            })()}
                          </td>
                          <td className="p-4">
                            <select
                              value={b.status || 'published'}
                              onChange={(e) =>
                                updateBusinessStatus(
                                  b.id,
                                  e.target.value as 'published' | 'pending_approval' | 'suspended',
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-slate-200 outline-none"
                            >
                              <option value="published">Published (Live)</option>
                              <option value="pending_approval">Pending Approval</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  setManualSubModal({
                                    open: true,
                                    entityType: 'business',
                                    entityId: b.id,
                                    entityName: b.name_en,
                                    phone: b.phone,
                                  });
                                  setSubPlanChoice('premium');
                                  setSubExpiryDays(365);
                                  setSubPaymentRef('Admin Manual Grant');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-[11px] font-bold border border-amber-500/30 transition flex items-center gap-1"
                                title="Assign or Upgrade Subscription"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Sub</span>
                              </button>
                              <button
                                onClick={() =>
                                  setDeleteConfirmModal({
                                    open: true,
                                    type: 'business',
                                    id: b.id,
                                    title: b.name_en,
                                    phone: b.phone,
                                  })
                                }
                                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                                title="Delete Business & Release Phone"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {(filteredBusinesses.length > getVisibleCount('businesses') || hasMoreServer.businesses) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('businesses'), filteredBusinesses.length)} loaded ({overviewCounts.businesses ?? filteredBusinesses.length} total businesses)
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'businesses'}
                      onClick={() => loadMoreRows('businesses')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'businesses' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── TAB: HOT DEALS & OFFERS ─── */}
          {activeTab === 'hot_deals' && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-900/40 via-red-900/30 to-slate-900 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-black uppercase tracking-wider mb-2">
                    <Flame className="w-3.5 h-3.5" />
                    Hot Deals & Offers Moderation
                  </div>
                  <h2 className="text-xl font-black text-white">Live Merchant & Professional Offers</h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                    Offers are published by registered Businesses and Skilled Professionals via the Kurnool One mobile app and website. Administrators can pin high-value deals to <strong className="text-amber-400">★ Featured</strong>, broadcast one-time push notifications, or remove non-compliant deals.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="px-3 py-2 bg-slate-950/80 rounded-xl border border-slate-800 text-center">
                    <div className="text-base font-black text-white">{offersList.length}</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Total Deals</div>
                  </div>
                  <div className="px-3 py-2 bg-amber-500/10 rounded-xl border border-amber-500/30 text-center">
                    <div className="text-base font-black text-amber-400">{offersList.filter(o => o.isFeatured).length}</div>
                    <div className="text-[10px] text-amber-300 font-bold uppercase">Featured</div>
                  </div>
                </div>
              </div>

              {/* Pending Push vs Push Sent Sub-Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 gap-1">
                  <button
                    type="button"
                    onClick={() => setDealsPushTab('pending')}
                    className={`px-4 py-2 rounded-lg text-xs font-black transition cursor-pointer ${
                      dealsPushTab === 'pending'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pending Push ({offersList.filter((o: any) => !o.pushSent).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDealsPushTab('sent')}
                    className={`px-4 py-2 rounded-lg text-xs font-black transition cursor-pointer ${
                      dealsPushTab === 'sent'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Push Sent ({offersList.filter((o: any) => Boolean(o.pushSent)).length})
                  </button>
                </div>
                {hasMoreServer.hot_deals && (
                  <button
                    type="button"
                    disabled={loadingMoreKey === 'hot_deals'}
                    onClick={() => loadMoreRows('hot_deals')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {loadingMoreKey === 'hot_deals' ? 'Loading...' : `Load More Deals (+${ADMIN_PAGE_SIZE})`}
                  </button>
                )}
              </div>

              {/* Deals Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {offersList.filter((o: any) => (dealsPushTab === 'pending' ? !o.pushSent : Boolean(o.pushSent))).length === 0 ? (
                  <div className="col-span-full p-12 text-center text-slate-500 bg-slate-900 border border-slate-800 rounded-2xl">
                    {dealsPushTab === 'pending'
                      ? 'All loaded deals have already been pushed! Click Load More if there are older deals.'
                      : 'No deals have been broadcast as push notifications yet.'}
                  </div>
                ) : (
                  offersList
                    .filter((o: any) => (dealsPushTab === 'pending' ? !o.pushSent : Boolean(o.pushSent)))
                    .map((deal) => {
                    const rawExp = (deal as any).expiresAt || deal.validUntil;
                    const expMs =
                      rawExp && typeof rawExp === 'string'
                        ? /^\d{4}-\d{2}-\d{2}$/.test(rawExp.trim())
                          ? new Date(`${rawExp.trim()}T23:59:59+05:30`).getTime()
                          : new Date(rawExp.trim()).getTime()
                        : NaN;
                    const dealExpired = !Number.isNaN(expMs) && expMs < Date.now();
                    return (
                    <div key={deal.id} className={`bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg flex flex-col ${dealExpired ? 'opacity-80' : ''}`}>
                      <div className="h-44 w-full relative overflow-hidden bg-slate-950">
                        {deal.bannerUrl || (deal.images && deal.images[0]) ? (
                          <img
                            src={deal.bannerUrl || deal.images?.[0]}
                            alt={deal.title_en}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-700">
                            <Flame className="w-12 h-12 text-rose-500/40" />
                          </div>
                        )}
                        <span className="absolute top-3 left-3 px-3 py-1 bg-rose-600 text-white font-black text-[11px] rounded-lg shadow-md uppercase">
                          {deal.discountText || 'SPECIAL OFFER'}
                        </span>
                        {dealExpired && (
                          <span className="absolute bottom-3 left-3 px-2.5 py-0.5 bg-slate-700/95 border border-white/70 text-white font-black text-[10px] rounded-md shadow-md uppercase tracking-wider">
                            EXPIRED
                          </span>
                        )}
                        {deal.isFeatured && (
                          <span className="absolute top-3 right-3 px-2 py-0.5 bg-amber-500 text-slate-950 font-black text-[10px] rounded-md shadow-md uppercase">
                            ★ Featured
                          </span>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                              {deal.category}
                            </span>
                            <span className="text-[10px] font-bold text-rose-400">
                              {deal.validUntil || 'Active'}
                            </span>
                          </div>
                          <h3 className="text-base font-black text-white mt-1 leading-snug">
                            {deal.title_en}
                          </h3>
                          {deal.title_te && (
                            <p className="text-xs text-rose-300/80 font-medium">{deal.title_te}</p>
                          )}
                          <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                            {deal.description_en}
                          </p>
                          <div className="text-xs font-bold text-blue-400 mt-2">
                            🏪 {deal.businessName || 'Merchant'}
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
                            {deal.phone && (
                              <span className="font-mono">📞 {deal.phone}</span>
                            )}
                            <span className="font-mono text-emerald-400">👁️ {Number((deal as any).views ?? (deal as any).viewCount ?? 0)} views</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                          <button
                            onClick={() => handleToggleDealFeature(deal.id, deal.isFeatured)}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition ${
                              deal.isFeatured
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {deal.isFeatured ? '★ Featured' : 'Feature'}
                          </button>

                          <div className="flex items-center gap-2">
                            {(deal as any).pushSent ? (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                                ✓ Push Sent
                              </span>
                            ) : (
                              <button
                                onClick={() => handleBroadcastDealPush(deal)}
                                className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold transition cursor-pointer flex items-center gap-1 border border-amber-500/30"
                                title="Send Instant Push Alert to All Users (One-time only)"
                              >
                                <Bell className="w-3.5 h-3.5" />
                                <span>Send Push</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteDeal(deal.id)}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition cursor-pointer"
                              title="Delete Deal"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                  })
                )}
              </div>
            </div>
          )}

          {/* ─── TAB: REPORTED CONTENT MODERATION ─── */}
          {activeTab === 'reported_content' && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-900/40 via-orange-900/30 to-slate-900 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
                    <Flag className="w-3.5 h-3.5" />
                    Civic Moderation & Safety
                  </div>
                  <h2 className="text-xl font-black text-white">Reported Posts & Abuse Queue</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Review content reported by Kurnool citizens for community guidelines violations, spam, or inappropriate submissions.
                  </p>
                </div>
                <button
                  onClick={loadData}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Queue</span>
                </button>
              </div>

              {/* Reports Table / List */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="py-3.5 px-4">Item Type</th>
                        <th className="py-3.5 px-4">Details / Title</th>
                        <th className="py-3.5 px-4">Report Reason</th>
                        <th className="py-3.5 px-4">Reports Count</th>
                        <th className="py-3.5 px-4 text-right">Moderation Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium text-slate-300">
                      {reportsList.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">
                            🛡️ No flagged content! The community feed is clean and within guidelines.
                          </td>
                        </tr>
                      ) : (
                        reportsList.map((rep) => (
                          <tr key={rep.id} className="hover:bg-slate-800/40 transition">
                            <td className="p-4">
                              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold uppercase">
                                {rep.reportType === 'community_post' ? 'Community Post' : (rep.itemType || 'User Report')}
                              </span>
                            </td>
                            <td className="p-4 max-w-sm">
                              <span className="block font-bold text-white text-sm">
                                {rep.title_en || rep.postTitle || rep.content || rep.targetTitle || 'Reported media'}
                              </span>
                              <span className="block text-[11px] text-slate-400 mt-0.5 truncate">
                                Target: {rep.targetCollection || 'item'} / {rep.targetId || rep.id}
                              </span>
                              {rep.reporterPhone && (
                                <span className="block text-[10px] text-blue-400 font-mono mt-0.5">
                                  Reporter: {rep.reporterPhone}
                                </span>
                              )}
                            </td>
                            <td className="p-4 max-w-xs">
                              <span className="text-amber-400 font-medium block">
                                {rep.reason || 'Flagged by users for review'}
                              </span>
                              {rep.details && (
                                <span className="block text-[11px] text-slate-400 mt-0.5 break-words">
                                  {rep.details}
                                </span>
                              )}
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-[11px]">
                                {rep.reportCount || 1} Reports
                              </span>
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button
                                onClick={() => handleDismissReport(rep)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] transition cursor-pointer"
                              >
                                Dismiss
                              </button>
                              <button
                                onClick={() => handleDeleteReportedItem(rep)}
                                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] transition shadow-md cursor-pointer"
                              >
                                Delete Content
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}


          {/* ─── TAB 3: PROFESSIONALS ────────────────────────────────────────── */}
          {activeTab === 'professionals' && (
            <div className="space-y-4">
              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search professional by name, skill, phone..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="pending_approval">Pending Approval</option>
                    <option value="suspended">Suspended</option>
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none max-w-xs"
                  >
                    <option value="all">All Skills ({PROFESSIONAL_CATEGORIES.length})</option>
                    {PROFESSIONAL_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en}
                      </option>
                    ))}
                  </select>

                  <select
                    value={expiryFilter}
                    onChange={(e) => setExpiryFilter(e.target.value as any)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="all">All Plans / Expiry</option>
                    <option value="expired">Expired Only</option>
                    <option value="expiring_7">Expiring ≤ 7 Days</option>
                    <option value="expiring_30">Expiring ≤ 30 Days</option>
                    <option value="paid">Active Paid</option>
                    <option value="free">Free Basic</option>
                  </select>

                  <select
                    value={expirySort}
                    onChange={(e) => setExpirySort(e.target.value as any)}
                    className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none"
                  >
                    <option value="default">Sort: Default</option>
                    <option value="expiry_soonest">Expiring Soonest</option>
                    <option value="expiry_latest">Latest Expiry</option>
                    <option value="expired_first">Expired First</option>
                  </select>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Professional</th>
                      <th className="p-4">Registered Account / Owner</th>
                      <th className="p-4">Skill Category</th>
                      <th className="p-4">Phone / WhatsApp</th>
                      <th className="p-4">Plan &amp; Expiry</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {filteredPros.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          No professionals registered yet.
                        </td>
                      </tr>
                    ) : (
                      filteredPros.slice(0, getVisibleCount('professionals')).map((p) => (
                        <tr key={p.id} className="hover:bg-slate-800/40 transition">
                          <td className="p-4">
                            <span className="block font-bold text-white text-sm">{p.fullName}</span>
                            <span className="block text-[11px] text-slate-400">
                              {p.experienceYears ? `${p.experienceYears} Years Exp` : 'Professional'}
                            </span>
                          </td>
                          <td className="p-4">
                            {(() => {
                              const email = resolveOwnerEmail(p as any);
                              const uid = p.userId || (p as any).ownerUid;
                              const acct = uid ? ownerAccountsMap[uid] : undefined;
                              return (
                                <>
                                  <span className={`block font-mono text-xs ${email ? 'text-blue-400' : 'text-slate-400'}`}>
                                    {email || (acct?.phone ? `Phone: ${acct.phone}` : 'No email on account')}
                                  </span>
                                  {uid ? (
                                    <span className="block text-[10px] text-slate-500 mt-0.5">
                                      UID: {uid.slice(0, 8)}…
                                    </span>
                                  ) : null}
                                </>
                              );
                            })()}
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 rounded-lg bg-teal-500/10 text-teal-300 font-mono text-[10px] border border-teal-500/20">
                              {p.category}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="block font-mono text-slate-300">{p.phone}</span>
                            {p.whatsapp && (
                              <span className="block text-[10px] text-emerald-400 font-mono">
                                WA: {p.whatsapp}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className="text-slate-300 block font-semibold">
                              {p.tier === 'featured' || p.tier === 'premium' ? '👑 Elite Pro' : p.tier === 'standard' || p.paymentStatus === 'paid' ? '☑️ Standard Pro' : 'Free Basic'}
                            </span>
                            {p.planExpiresAt ? (() => {
                              const dLeft = getExpiryDaysLeft(p.planExpiresAt);
                              return (
                                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  dLeft !== null && dLeft < 0
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : dLeft !== null && dLeft <= 14
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-emerald-500/15 text-emerald-300'
                                }`}>
                                  {dLeft !== null && dLeft < 0
                                    ? `Expired ${Math.abs(dLeft)}d ago (${p.planExpiresAt})`
                                    : `Exp: ${p.planExpiresAt}${dLeft !== null ? ` (${dLeft}d)` : ''}`}
                                </span>
                              );
                            })() : (
                              <span className="text-[10px] text-slate-500 block">
                                {p.hourlyRate || p.visitingCharges || p.startingPrice || 'On Quote'}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <select
                              value={p.status || 'active'}
                              onChange={(e) =>
                                updateProfessionalStatus(
                                  p.id,
                                  e.target.value as 'active' | 'pending' | 'suspended',
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-slate-200 outline-none"
                            >
                              <option value="active">Active</option>
                              <option value="pending">Pending</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  setManualSubModal({
                                    open: true,
                                    entityType: 'professional',
                                    entityId: p.id,
                                    entityName: p.fullName,
                                    phone: p.phone,
                                  });
                                  setSubPlanChoice('premium');
                                  setSubExpiryDays(365);
                                  setSubPaymentRef('Admin Manual Grant');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-[11px] font-bold border border-teal-500/30 transition flex items-center gap-1"
                                title="Assign or Upgrade Subscription"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Sub</span>
                              </button>
                              <button
                                onClick={() =>
                                  setDeleteConfirmModal({
                                    open: true,
                                    type: 'professional',
                                    id: p.id,
                                    title: p.fullName,
                                    phone: p.phone,
                                  })
                                }
                                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                                title="Delete Professional & Release Phone"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {(filteredPros.length > getVisibleCount('professionals') || hasMoreServer.professionals) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('professionals'), filteredPros.length)} loaded ({overviewCounts.professionals ?? filteredPros.length} total pros)
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'professionals'}
                      onClick={() => loadMoreRows('professionals')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'professionals' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}



          {/* ─── TAB 4: TOURIST PLACES ───────────────────────────────────────── */}
          {activeTab === 'places' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Compass className="w-5 h-5 text-blue-400" />
                    <span>Historic Landmarks & Tourist Spots</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage Konda Reddy Buruju, Belum Caves, Rock Garden & Heritage spots ({places.length} total)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPlace(null);
                    setPlaceForm({
                      type: 'landmark',
                      name_en: '',
                      name_te: '',
                      description_en: '',
                      description_te: '',
                      address: '',
                      timings: '09:00 AM - 06:00 PM',
                      entryFee: 'Free',
                      bestTimeToVisit: 'October to March',
                      dressCodeRules: '',
                      photos: '',
                      latitude: 15.8281,
                      longitude: 78.0373,
                      isPromoted: false,
                    });
                    setShowPlaceModal(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Historic Place</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {places.map((place) => (
                  <div
                    key={place.id}
                    className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {place.photos && place.photos[0] && (
                        <div className="h-44 w-full relative overflow-hidden bg-slate-950">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={place.photos[0]}
                            alt={place.name_en}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-slate-950/80 text-white text-[10px] font-bold">
                            {place.type}
                          </span>
                        </div>
                      )}
                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-white text-base">{place.name_en}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{place.description_en}</p>
                        <div className="text-[11px] text-slate-400 space-y-1 pt-2 border-t border-slate-800">
                          <div>📍 {place.address}</div>
                          <div>⏰ {place.timings}</div>
                          <div>🎟️ {place.entryFee || 'Free'}</div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingPlace(place);
                          setPlaceForm({
                            type: place.type,
                            name_en: place.name_en,
                            name_te: place.name_te,
                            description_en: place.description_en,
                            description_te: place.description_te,
                            address: place.address,
                            timings: place.timings,
                            entryFee: place.entryFee || 'Free',
                            bestTimeToVisit: place.bestTimeToVisit || '',
                            dressCodeRules: place.dressCodeRules || '',
                            photos: place.photos?.join('\n') || '',
                            latitude: place.latitude || 15.8281,
                            longitude: place.longitude || 78.0373,
                            mapUrl: (place as any).mapUrl || '',
                            isPromoted: Boolean(place.isPromoted),
                          });
                          setShowPlaceModal(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() =>
                          setDeleteConfirmModal({
                            open: true,
                            type: 'place',
                            id: place.id,
                            title: place.name_en,
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB 5: PLACES OF WORSHIP ────────────────────────────────────── */}
          {activeTab === 'worship' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Church className="w-5 h-5 text-amber-400" />
                    <span>Places of Worship & Sacred Shrines</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage Temples, Masjids, Churches & Visitor dress code rules ({worshipPlaces.length} total)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPlace(null);
                    setPlaceForm({
                      type: worshipTypeFilter === 'all' ? 'temple' : worshipTypeFilter,
                      name_en: '',
                      name_te: '',
                      description_en: '',
                      description_te: '',
                      address: '',
                      timings: '06:00 AM - 08:30 PM',
                      entryFee: 'Free',
                      bestTimeToVisit: 'Morning & Evening',
                      dressCodeRules: 'Modest & Respectful Attire',
                      photos: '',
                      mapUrl: '',
                      latitude: 15.8281,
                      longitude: 78.0373,
                      isPromoted: false,
                    });
                    setShowPlaceModal(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Place of Worship</span>
                </button>
              </div>

              {/* Filter by Temple / Masjid / Church + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all', label: `All (${worshipPlaces.length})` },
                    { id: 'temple', label: `🛕 Temples (${worshipPlaces.filter((w) => (w.type || '').toLowerCase() === 'temple').length})` },
                    { id: 'masjid', label: `🕌 Masjids (${worshipPlaces.filter((w) => (w.type || '').toLowerCase() === 'masjid').length})` },
                    { id: 'church', label: `⛪ Churches (${worshipPlaces.filter((w) => (w.type || '').toLowerCase() === 'church').length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setWorshipTypeFilter(f.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        worshipTypeFilter === f.id
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={worshipSearch}
                  onChange={(e) => setWorshipSearch(e.target.value)}
                  placeholder="Search temple, masjid, church..."
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none w-full sm:w-64"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {worshipPlaces
                  .filter((wp) => {
                    const matchType = worshipTypeFilter === 'all' || (wp.type || '').toLowerCase() === worshipTypeFilter;
                    const q = worshipSearch.trim().toLowerCase();
                    const matchQ = !q || (wp.name_en || '').toLowerCase().includes(q) || (wp.address || '').toLowerCase().includes(q);
                    return matchType && matchQ;
                  })
                  .map((wp) => (
                  <div
                    key={wp.id}
                    className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {wp.photos && wp.photos[0] && (
                        <div className="h-44 w-full relative overflow-hidden bg-slate-950">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={wp.photos[0]}
                            alt={wp.name_en}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-amber-950/80 text-amber-300 text-[10px] font-bold uppercase">
                            {wp.type}
                          </span>
                        </div>
                      )}
                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-white text-base">{wp.name_en}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{wp.description_en}</p>
                        <div className="text-[11px] text-slate-400 space-y-1 pt-2 border-t border-slate-800">
                          <div>📍 {wp.address}</div>
                          <div>⏰ {wp.timings}</div>
                          {wp.dressCodeRules && <div>👗 Rules: {wp.dressCodeRules}</div>}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingPlace(wp);
                          setPlaceForm({
                            type: wp.type,
                            name_en: wp.name_en,
                            name_te: wp.name_te,
                            description_en: wp.description_en,
                            description_te: wp.description_te,
                            address: wp.address,
                            timings: wp.timings,
                            entryFee: wp.entryFee || 'Free',
                            bestTimeToVisit: wp.bestTimeToVisit || '',
                            dressCodeRules: wp.dressCodeRules || '',
                            photos: wp.photos?.join('\n') || '',
                            latitude: wp.latitude || 15.8281,
                            longitude: wp.longitude || 78.0373,
                            mapUrl: (wp as any).mapUrl || '',
                            isPromoted: Boolean(wp.isPromoted),
                          });
                          setShowPlaceModal(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() =>
                          setDeleteConfirmModal({
                            open: true,
                            type: 'place',
                            id: wp.id,
                            title: wp.name_en,
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB: PLATFORM CUSTOMER LEADS ───────────────────────────────── */}
          {activeTab === 'leads' && (
            <div className="space-y-6">
              {/* Leads Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Total Inquiries
                  </span>
                  <span className="text-2xl font-black text-white">{leads.length}</span>
                </div>
                <div className="p-5 rounded-2xl bg-emerald-950/40 border border-emerald-800/40">
                  <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1">
                    Direct Phone Calls
                  </span>
                  <span className="text-2xl font-black text-emerald-300">
                    {leads.filter(l => l.actionType === 'call').length}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-teal-950/40 border border-teal-800/40">
                  <span className="block text-[10px] font-bold text-teal-400 uppercase tracking-wider mb-1">
                    WhatsApp Chats
                  </span>
                  <span className="text-2xl font-black text-teal-300">
                    {leads.filter(l => l.actionType === 'whatsapp').length}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-blue-950/40 border border-blue-800/40">
                  <span className="block text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1">
                    Profile Views & Quotes
                  </span>
                  <span className="text-2xl font-black text-blue-300">
                    {leads.filter(l => l.actionType === 'view' || l.actionType === 'quote').length}
                  </span>
                </div>
              </div>

              {/* Business Performance Analytics: Top 10 Leaderboard */}
              {leads.length > 0 && (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                        <TrendingUp className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-white">🏆 Performance Leaderboard — Top 10 Businesses & Pros</h3>
                        <p className="text-[11px] text-slate-400">Ranked by total phone calls, WhatsApp leads, and citizen engagement</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(() => {
                      const map: Record<string, { title: string; calls: number; whatsapp: number; views: number; total: number }> = {};
                      leads.forEach((l) => {
                        const key = l.targetTitle || l.targetName || l.businessName || l.professionalName || 'General Listing';
                        if (!map[key]) {
                          map[key] = { title: key, calls: 0, whatsapp: 0, views: 0, total: 0 };
                        }
                        if (l.actionType === 'call') map[key].calls += 1;
                        else if (l.actionType === 'whatsapp') map[key].whatsapp += 1;
                        else map[key].views += 1;
                        map[key].total += 1;
                      });
                      const sorted = Object.values(map).sort((a, b) => b.total - a.total).slice(0, 10);

                      return sorted.map((item, idx) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                              idx === 0 ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' :
                              idx === 1 ? 'bg-slate-300 text-slate-950' :
                              idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <span className="block text-xs font-bold text-white truncate">{item.title}</span>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                                <span className="text-emerald-400">📞 {item.calls} calls</span>
                                <span>•</span>
                                <span className="text-teal-400">💬 {item.whatsapp} WA</span>
                                <span>•</span>
                                <span className="text-blue-400">👁️ {item.views} views</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-sm font-black text-emerald-400 font-mono">{item.total}</span>
                            <span className="block text-[9px] text-slate-500 uppercase font-bold">Leads</span>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Leads Table */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                <div className="p-5 border-b border-slate-800 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <PhoneCall className="w-5 h-5 text-emerald-400" />
                      <div>
                        <h3 className="text-sm font-black text-white">Customer &amp; Client Leads ({filteredLeads.length})</h3>
                        <p className="text-[11px] text-slate-400">Captured when Kurnool citizens call, WhatsApp, or view listings</p>
                      </div>
                    </div>
                    <button
                      onClick={loadData}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {/* Filter Pills + Search */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: 'all' as const, label: `All (${leads.length})` },
                        {
                          id: 'contact' as const,
                          label: `📞 Calls & WhatsApp (${leads.filter((l) => l.actionType === 'call' || l.actionType === 'whatsapp').length})`,
                        },
                        {
                          id: 'view' as const,
                          label: `👁️ Views & Quotes (${leads.filter((l) => l.actionType === 'view' || l.actionType === 'quote').length})`,
                        },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setLeadActionFilter(tab.id);
                            setVisibleCounts((prev) => ({ ...prev, leads: ADMIN_PAGE_SIZE }));
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                            leadActionFilter === tab.id
                              ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={leadSearch}
                        onChange={(e) => {
                          setLeadSearch(e.target.value);
                          setVisibleCounts((prev) => ({ ...prev, leads: ADMIN_PAGE_SIZE }));
                        }}
                        placeholder="Search customer, phone, listing..."
                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {filteredLeads.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 text-xs">
                    {leads.length === 0
                      ? 'No customer leads recorded yet. When users tap Call or WhatsApp on the web or mobile app, leads will appear here in real time.'
                      : 'No leads match your selected filter or search query.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="px-5 py-3 font-extrabold">Citizen / Customer</th>
                          <th className="px-5 py-3 font-extrabold">Inquiry Type</th>
                          <th className="px-5 py-3 font-extrabold">Target Listing</th>
                          <th className="px-5 py-3 font-extrabold">Area</th>
                          <th className="px-5 py-3 font-extrabold">Timestamp</th>
                          <th className="px-5 py-3 font-extrabold text-right">Direct Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {filteredLeads.slice(0, getVisibleCount('leads')).map((lead) => {
                          const timeStr = lead.createdAt?.toDate
                            ? lead.createdAt.toDate().toLocaleString('en-IN')
                            : (lead.createdAt?.seconds ? new Date(lead.createdAt.seconds * 1000).toLocaleString('en-IN') : 'Just now');
                          return (
                            <tr key={lead.id} className="hover:bg-slate-800/40 transition">
                              <td className="px-5 py-3.5">
                                <span className="block font-bold text-white text-xs">
                                  {lead.citizenName || 'Kurnool Resident'}
                                </span>
                                <span className="block text-[11px] text-slate-400 font-mono">
                                  {lead.citizenPhone || 'Web Visitor'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                  lead.actionType === 'call'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                    : lead.actionType === 'whatsapp'
                                    ? 'bg-teal-500/10 text-teal-400 border border-teal-500/30'
                                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                                }`}>
                                  {lead.actionType === 'call' && '📞 Phone Call'}
                                  {lead.actionType === 'whatsapp' && '💬 WhatsApp'}
                                  {lead.actionType === 'view' && '👁️ Profile View'}
                                  {lead.actionType === 'quote' && '📝 Quote Request'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className="font-bold text-slate-200 block text-xs">
                                  {lead.targetName || lead.targetId}
                                </span>
                                <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                                  {lead.targetType}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-slate-400 text-xs">
                                {lead.citizenArea || 'Kurnool City'}
                              </td>
                              <td className="px-5 py-3.5 text-slate-400 text-[11px] font-mono">
                                {timeStr}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                {lead.citizenPhone ? (
                                  <div className="flex items-center justify-end gap-2">
                                    <a
                                      href={`tel:${lead.citizenPhone}`}
                                      className="p-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition"
                                      title="Call Customer"
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                    </a>
                                    <a
                                      href={`https://wa.me/${lead.citizenPhone.replace(/[^0-9]/g, '')}`}
                                      target="_blank"
                                      className="p-1.5 rounded-lg bg-teal-600/20 text-teal-400 hover:bg-teal-600 hover:text-white transition"
                                      title="Chat on WhatsApp"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-600">Online</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {(filteredLeads.length > getVisibleCount('leads') || hasMoreServer.leads) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('leads'), filteredLeads.length)} loaded ({overviewCounts.leads ?? filteredLeads.length} total leads)
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'leads'}
                      onClick={() => loadMoreRows('leads')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'leads' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── TAB 7: TAXONOMY & CATEGORIES ────────────────────────────────── */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              {/* Category Actions Bar */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-black text-white">
                    Master Categories & Subcategories ({categoriesList.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage all 36 categories, icons, colors, and subcategories dynamically in Firestore.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSyncCategories}
                    disabled={syncingCategories}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingCategories ? 'animate-spin' : ''}`} />
                    <span>{syncingCategories ? 'Syncing...' : '⚡ Sync 36 Categories to Firestore'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCatModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>

              {/* Categories Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoriesList.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shadow-inner"
                            style={{
                              backgroundColor: cat.color ? `${cat.color}25` : '#2563EB25',
                              color: cat.color || '#3B82F6',
                              border: `1px solid ${cat.color || '#3B82F6'}40`,
                            }}
                          >
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-black text-white text-xs block">
                              {idx + 1}. {cat.name_en}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">{cat.name_te}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id, cat.name_en)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Subcategories */}
                      <div className="pt-2 border-t border-slate-800">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                            Subcategories ({cat.subcategories?.length || 0})
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAddSubcatModal(cat.id)}
                            className="text-[10px] text-blue-400 hover:underline font-bold"
                          >
                            + Add Subcat
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto pr-1">
                          {cat.subcategories && cat.subcategories.length > 0 ? (
                            cat.subcategories.map((sub) => (
                              <span
                                key={sub.id}
                                className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-medium"
                              >
                                {sub.name_en}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-600">No subcategories defined</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-mono">ID: {cat.id}</span>
                      <span className="font-mono" style={{ color: cat.color }}>● {cat.color || '#3B82F6'}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Professional Categories Reference */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <h3 className="text-base font-black text-white mb-2">
                  Specialized Professional Categories ({PROFESSIONAL_CATEGORIES.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PROFESSIONAL_CATEGORIES.map((pro, idx) => (
                    <div
                      key={pro.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-white block">
                          {idx + 1}. {pro.name_en}
                        </span>
                        <span className="text-[11px] text-slate-400">{pro.name_te}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{pro.placeholderRate || 'Custom'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 8: MANUAL PUSH NOTIFICATIONS & BROADCASTS ─────────────── */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              {/* Firebase Console FCM Guide Banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-red-500/10 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xl">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
                      FCM Push Notifications & Lock Screen Alerts
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white">
                    Looking for Push Notifications in Firebase Console?
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    In Firebase Console, open the left sidebar under{' '}
                    <strong className="text-white">Engage / Messaging</strong> to trigger lock-screen device push campaigns to Android phones anytime.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
                  <a
                    href="https://console.firebase.google.com/project/kurnool-kaburlu/notification"
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/30 transition flex items-center justify-center gap-2"
                  >
                    <span>Open Firebase Messaging</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="text-[10px] text-slate-400 text-center font-mono">
                    Project: kurnool-kaburlu
                  </span>
                </div>
              </div>

              {/* Compose New Broadcast Card */}
              <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 shadow-xl">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">
                        Compose Manual Broadcast Push
                      </h3>
                      <p className="text-xs text-slate-400">
                        Instantly sends notifications to all citizen apps, business feeds, and live website visitors.
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Real-time Firestore Push
                  </span>
                </div>

                <form onSubmit={handleSendBroadcast} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1.5">
                        Notification Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={notificationForm.title}
                        onChange={(e) => setNotificationForm({ ...notificationForm, title: e.target.value })}
                        placeholder="e.g. Mega Ugadi Festive Offers Live in Kurnool!"
                        className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1.5">
                          Category / Tag
                        </label>
                        <select
                          value={notificationForm.category}
                          onChange={(e) => setNotificationForm({ ...notificationForm, category: e.target.value as any })}
                          className="w-full px-3.5 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500"
                        >
                          <option value="general">📢 General Announcement</option>
                          <option value="deal">🏷️ Deal / Offer Alert</option>
                          <option value="breaking">⚡ Breaking City News</option>
                          <option value="alert">⚠️ Emergency / Public Alert</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1.5">
                          Target Audience
                        </label>
                        <select
                          value={notificationForm.targetAudience}
                          onChange={(e) => setNotificationForm({ ...notificationForm, targetAudience: e.target.value as any })}
                          className="w-full px-3.5 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500"
                        >
                          <option value="all">👥 All Kurnool Users (100%)</option>
                          <option value="citizens">👤 Citizens Only</option>
                          <option value="businesses">🏬 Registered Businesses</option>
                          <option value="professionals">🔧 Service Professionals</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1.5">
                      Message Content (English or Telugu) *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={notificationForm.body}
                      onChange={(e) => setNotificationForm({ ...notificationForm, body: e.target.value })}
                      placeholder="e.g. Top stores in Kurnool are offering up to 40% discount today on gold, clothing, and electronics. Open Kurnool One to discover deals near you!"
                      className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1.5">
                        Deep Link / Action Route
                      </label>
                      <input
                        type="text"
                        value={notificationForm.actionUrl}
                        onChange={(e) => setNotificationForm({ ...notificationForm, actionUrl: e.target.value })}
                        placeholder="e.g. /offers or /news or /directory or https://..."
                        className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono outline-none focus:border-blue-500 text-[11px]"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        App will navigate to this tab when user taps the notification.
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-slate-300 font-bold">
                          Banner Image (Optional)
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer transition">
                          {uploadingNotifBanner ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Image</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingNotifBanner}
                            onChange={handleUploadNotifBanner}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {notificationForm.imageUrl ? (
                        <div className="flex items-center gap-3 p-2 bg-slate-950 border border-slate-700 rounded-xl">
                          <img
                            src={notificationForm.imageUrl}
                            alt="Banner Preview"
                            className="w-14 h-14 object-cover rounded-lg border border-slate-700"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="text-xs text-white truncate block">{notificationForm.imageUrl}</span>
                            <button
                              type="button"
                              onClick={() => setNotificationForm({ ...notificationForm, imageUrl: '' })}
                              className="text-[11px] text-red-400 hover:underline mt-0.5"
                            >
                              Remove Image
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500 block">
                          Upload banner image to show rich preview inside notifications.
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                    <span className="text-slate-400 text-xs">
                      Sender: <strong className="text-white">Kurnool One Admin Console</strong>
                    </span>
                    <button
                      type="submit"
                      disabled={sendingNotification}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white font-black text-xs shadow-lg shadow-blue-600/30 transition flex items-center gap-2 cursor-pointer"
                    >
                      <Send className={`w-4 h-4 ${sendingNotification ? 'animate-bounce' : ''}`} />
                      <span>{sendingNotification ? 'Broadcasting...' : 'Broadcast Push Notification Now'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Sent Notifications History */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-white">
                      Sent Broadcast History ({notificationsList.length})
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      All manual push notifications broadcasted through Kurnool One.
                    </p>
                  </div>
                  <button
                    onClick={loadData}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>

                {notificationsList.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 space-y-2">
                    <Bell className="w-8 h-8 mx-auto text-slate-600" />
                    <p className="text-sm font-bold text-slate-400">No broadcast notifications sent yet</p>
                    <p className="text-xs">Use the composer above to broadcast news, offers, or alerts to all app users.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                          <th className="py-3 px-4">Notification</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Audience</th>
                          <th className="py-3 px-4">Deep Link</th>
                          <th className="py-3 px-4">Sent At</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {notificationsList.map((notif) => (
                          <tr key={notif.id} className="hover:bg-slate-800/40 transition">
                            <td className="py-3.5 px-4 max-w-xs">
                              <span className="font-bold text-white block text-xs">
                                {notif.title}
                              </span>
                              <span className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">
                                {notif.body}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                notif.category === 'deal'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : notif.category === 'breaking'
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                  : notif.category === 'alert'
                                  ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                                  : notif.category === 'event'
                                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                                  : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              }`}>
                                {notif.category}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="text-[11px] text-slate-300 capitalize font-medium">
                                {notif.targetAudience === 'all' ? '👥 All Users' : notif.targetAudience}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="text-[10px] font-mono text-blue-400">
                                {notif.actionUrl || '/'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-400 text-[11px] font-mono">
                              {notif.sentAt || 'Recently'}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => notif.id && handleDeleteNotification(notif.id)}
                                className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition"
                                title="Delete Notification"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {notificationsList.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">
                      Showing <strong className="text-white">{notificationsList.length}</strong>
                      {overviewCounts.notifications ? ` of ${overviewCounts.notifications}` : ''} sent broadcasts (latest first)
                    </span>
                    {hasMoreServer.notifications ? (
                      <button
                        type="button"
                        disabled={loadingMoreKey === 'notifications'}
                        onClick={() => loadMoreRows('notifications')}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-black transition"
                      >
                        {loadingMoreKey === 'notifications' ? 'Loading Next 10...' : 'Load More (+10)'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-400">✓ All broadcasts loaded</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── TAB: CITY NEWS & CITIZEN JOURNALISM ──────────────────────── */}
          {activeTab === 'news' && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-blue-400" />
                    <span>Citizen Journalism & News Desk</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Review and moderate local news submitted by citizens and local reporters across Kurnool.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    onClick={() => setShowPostNewsModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Post Official News</span>
                  </button>
                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    {newsList.filter(n => n.status === 'pending_approval').length} Pending Review
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    {newsList.filter(n => n.status === 'published' || !n.status).length} Published Live
                  </span>
                </div>
              </div>

              {/* Pending Approvals Section */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Pending Citizen Submissions (Requires Action)</span>
                </h4>

                {newsList.filter(n => n.status === 'pending_approval').length === 0 ? (
                  <div className="p-8 text-center bg-slate-900/60 rounded-2xl border border-slate-800 text-xs text-slate-500">
                    🎉 No pending citizen news submissions awaiting review.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {newsList.filter(n => n.status === 'pending_approval').map(item => (
                      <div key={item.id} className="p-5 rounded-2xl bg-slate-900 border border-amber-500/40 shadow-xl space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase">
                              {item.category || 'Local'}
                            </span>
                            <h5 className="font-bold text-white text-sm mt-1">{item.title_en}</h5>
                            {item.title_te && <p className="text-xs text-slate-400">{item.title_te}</p>}
                          </div>
                          {item.area && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px]">
                              {item.area}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800/80 leading-relaxed line-clamp-4">
                          {item.content_en}
                        </p>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                          <span>Reporter: <strong className="text-slate-200">{item.authorName || item.source}</strong> ({item.authorPhone || 'No Phone'})</span>
                          <span>{item.publishedAt}</span>
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleRejectNews(item.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs transition"
                          >
                            Reject & Delete
                          </button>
                          <button
                            onClick={() => handleApproveNews(item.id)}
                            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-sm"
                          >
                            ✓ Approve & Publish Live
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Published Stories Section */}
              <div className="space-y-3 pt-6 border-t border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Published Stories Live on Mobile App & Website</span>
                </h4>

                <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300 min-w-[600px]">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="py-3 px-4">Headline</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Area</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {newsList.filter(n => n.status !== 'pending_approval').map(item => {
                        const isVideo = item.mediaType === 'video' || Boolean(item.videoUrl || item.youtubeUrl);
                        return (
                        <tr key={item.id} className="hover:bg-slate-800/40 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white">{item.title_en}</span>
                              {isVideo && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/40">
                                  {item.youtubeUrl && !item.videoUrl ? 'YOUTUBE' : item.videoAspectRatio === '9:16' ? 'REEL VIDEO' : 'VIDEO'}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 block mt-0.5">{item.source}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 font-bold">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400">{item.area || 'Kurnool'}</td>
                          <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">{item.publishedAt}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleRejectNews(item.id)}
                              className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition"
                              title="Delete Story"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB: HOUSE RENTALS (TO-LET) MODERATION ─── */}
          {activeTab === 'house_rentals' && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Home className="w-5 h-5 text-emerald-400" />
                    <span>House Rentals & To-Let Portal Moderation</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage rental property listings and vacancy availability across Kurnool.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    {rentalsList.filter(r => r.status === 'available').length} Vacant / Available
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 font-bold border border-slate-700">
                    {rentalsList.filter(r => r.status === 'rented').length} Rented
                  </span>
                </div>
              </div>

              {/* All Rental Listings Table */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300 min-w-[600px]">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-3 px-4">Property Title</th>
                      <th className="py-3 px-4">BHK</th>
                      <th className="py-3 px-4">Monthly Rent</th>
                      <th className="py-3 px-4">Area</th>
                      <th className="py-3 px-4">Landlord Phone</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {rentalsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-slate-500">
                          No rental listings found.
                        </td>
                      </tr>
                    ) : (
                      rentalsList.map(rental => (
                        <tr key={rental.id} className="hover:bg-slate-800/40 transition">
                          <td className="py-3 px-4 font-bold text-white max-w-[200px] truncate">
                            {rental.title_en}
                          </td>
                          <td className="py-3 px-4 font-bold text-emerald-400">{rental.bhk}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-200">
                            ₹{rental.monthlyRent?.toLocaleString('en-IN') || rental.monthlyRent}
                          </td>
                          <td className="py-3 px-4 text-slate-400">{rental.area}</td>
                          <td className="py-3 px-4 font-mono text-slate-300">
                            <a href={`tel:${rental.ownerPhone}`} className="hover:underline hover:text-blue-400">
                              {rental.ownerPhone}
                            </a>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => handleToggleRentalAvailability(rental.id, rental.status)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
                                rental.status === 'available'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {rental.status === 'available' ? '● Vacant' : '○ Rented'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleDeleteRental(rental.id)}
                              className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition"
                              title="Delete Listing"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}



          {/* ─── TAB: KURNOOL BAZAAR CLASSIFIEDS ─── */}
          {activeTab === 'marketplace' && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-amber-400" />
                    <span>Local Market (Products &amp; Listings)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage items and store products listed by Citizens, Businesses, and Skilled Professionals across Kurnool.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {([
                    { id: 'all', label: `All (${marketplaceList.length})` },
                    { id: 'business', label: `🏢 Stores (${marketplaceList.filter((m: any) => m.sourceType === 'business' || !!m.businessName).length})` },
                    { id: 'professional', label: `🔧 Pros (${marketplaceList.filter((m: any) => m.sourceType === 'professional' || !!m.proName).length})` },
                    { id: 'citizen', label: `👤 Citizens (${marketplaceList.filter((m: any) => (!m.sourceType || m.sourceType === 'user') && !m.businessName && !m.proName).length})` },
                  ] as const).map(f => (
                    <button
                      key={f.id}
                      onClick={() => setBazaarSellerFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl font-bold border transition ${
                        bazaarSellerFilter === f.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    {marketplaceList.filter(m => m.status === 'active').length} Active
                  </span>
                </div>
              </div>

              {/* All Marketplace Items Table */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300 min-w-[700px]">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-3 px-4">Item Name</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Seller / Source</th>
                      <th className="py-3 px-4">Seller Phone</th>
                      <th className="py-3 px-4">Area</th>
                      <th className="py-3 px-4">Views</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredBazaar.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-8 text-slate-500">
                          No marketplace listings found for this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBazaar.slice(0, getVisibleCount('marketplace')).map(item => (
                        <tr key={item.id} className="hover:bg-slate-800/40 transition">
                          <td className="py-3 px-4 font-bold text-white max-w-[200px] truncate">
                            {item.title_en}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">{item.price}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                              {(item as any).sourceType === 'professional'
                                ? `Pro: ${(item as any).proName || item.sellerName || 'Skilled Pro'}`
                                : (item as any).sourceType === 'business'
                                ? `Business: ${(item as any).businessName || 'Merchant'}`
                                : `Citizen: ${item.sellerName || 'User'}`}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-300">
                            <a href={`tel:${item.sellerPhone}`} className="hover:underline hover:text-blue-400">
                              {item.sellerPhone}
                            </a>
                          </td>
                          <td className="py-3 px-4 text-slate-400">{item.area || 'Kurnool'}</td>
                          <td className="py-3 px-4 font-mono text-emerald-400">
                            👁️ {Number((item as any).views ?? (item as any).viewCount ?? 0)}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => handleToggleMarketplaceStatus(item.id, item.status)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
                                item.status === 'active'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {item.status === 'active' ? '● Active' : item.status === 'sold' ? '○ Sold' : '○ Suspended'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleDeleteMarketplace(item.id)}
                              className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition"
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {(filteredBazaar.length > getVisibleCount('marketplace') || hasMoreServer.marketplace) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('marketplace'), filteredBazaar.length)} loaded ({overviewCounts.marketplace ?? filteredBazaar.length} total listings)
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'marketplace'}
                      onClick={() => loadMoreRows('marketplace')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'marketplace' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}


          {activeTab === 'partners' && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-slate-900 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 text-[11px] font-black uppercase tracking-wider mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Kurnool One Partner Program
                  </div>
                  <h2 className="text-xl font-black text-white">Partner Commission & UPI Payouts</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Tiered Commissions: ₹50–₹250 one-time initial onboarding commission per paid plan tier. Transfer via UPI &amp; record UTR below.
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Partner Code (KNL-...), Name, Phone, UPI..."
                      className="pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-purple-500 w-64 sm:w-72"
                    />
                  </div>
                  <button
                    onClick={loadData}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Partners</span>
                  <span className="text-2xl font-black text-white mt-1 block">{partnersList.length}</span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Pending Payouts</span>
                  <span className="text-2xl font-black text-amber-400 mt-1 block">
                    ₹{partnersList.reduce((sum, p) => sum + (p.pendingCommission || 0), 0)}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Total Paid Out</span>
                  <span className="text-2xl font-black text-emerald-400 mt-1 block">
                    ₹{partnersList.reduce((sum, p) => sum + (p.earnedCommission || 0), 0)}
                  </span>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Total Onboarded Shops</span>
                  <span className="text-2xl font-black text-blue-400 mt-1 block">
                    {partnersList.reduce((sum, p) => sum + (p.onboardedCount || 0), 0)}
                  </span>
                </div>
              </div>

              {/* Partners Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="py-3.5 px-4">Partner Details</th>
                        <th className="py-3.5 px-4">Referral Code</th>
                        <th className="py-3.5 px-4">UPI VPA</th>
                        <th className="py-3.5 px-4">Shops Onboarded</th>
                        <th className="py-3.5 px-4">Pending (₹)</th>
                        <th className="py-3.5 px-4">Total Paid (₹)</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Payout Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      {(() => {
                        const q = searchQuery.trim().toLowerCase();
                        const filteredPartners = q
                          ? partnersList.filter((p) => {
                              const code = (p.partnerCode || `KNL-${p.phone?.slice(-4) || ''}`).toLowerCase();
                              return (
                                code.includes(q) ||
                                (p.fullName || '').toLowerCase().includes(q) ||
                                (p.phone || '').toLowerCase().includes(q) ||
                                (p.upiId || '').toLowerCase().includes(q)
                              );
                            })
                          : partnersList;
                        if (filteredPartners.length === 0) {
                          return (
                            <tr>
                              <td colSpan={8} className="py-12 text-center text-slate-500">
                                {q
                                  ? `No partners matching "${searchQuery}". Try searching by Partner Code (e.g. KNL-7842), name, or phone.`
                                  : 'No partners registered yet. Citizens join via Partner Program in mobile app.'}
                              </td>
                            </tr>
                          );
                        }
                        return filteredPartners.map((partner) => {
                          const pendingAmt = partner.pendingCommission || 0;
                          return (
                            <tr key={partner.id} className="hover:bg-slate-800/40 transition">
                              <td className="py-3 px-4">
                                <span className="font-bold text-white block">{partner.fullName || 'Citizen Partner'}</span>
                                <span className="text-[11px] text-slate-400 font-mono">{partner.phone}</span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono font-bold text-purple-300">
                                  {partner.partnerCode || `KNL-${partner.phone?.slice(-4)}`}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="font-mono text-emerald-400 font-bold">{partner.upiId || 'Pending Setup'}</span>
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-white">
                                {partner.onboardedCount || 0}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-amber-400">
                                ₹{pendingAmt}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-400">
                                ₹{partner.earnedCommission || 0}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  pendingAmt > 0
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                }`}>
                                  {pendingAmt > 0 ? 'Payout Due' : 'All Clear'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => setReferralsModalPartner(partner)}
                                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
                                  >
                                    View Referrals
                                  </button>
                                  <button
                                    onClick={() => {
                                      setPayoutModalPartner(partner);
                                      setPayoutUtr('');
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow transition active:scale-95"
                                  >
                                    Process UPI Payout
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

      {/* ─── MODAL: VIEW PARTNER REFERRALS (ONBOARDED BUSINESSES & PROS) ─── */}
      {referralsModalPartner && (() => {
        const pCode = (referralsModalPartner.partnerCode || `KNL-${referralsModalPartner.phone?.slice(-4) || ''}`).toUpperCase();
        const refBusinesses = partnerReferralsData.businesses;
        const refPros = partnerReferralsData.pros;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-black text-white">
                    Referrals by {referralsModalPartner.fullName || referralsModalPartner.phone}
                  </h3>
                  <p className="text-xs text-purple-300 font-mono mt-0.5">
                    Partner Code: {pCode} • {refBusinesses.length} Businesses, {refPros.length} Professionals
                  </p>
                </div>
                <button
                  onClick={() => setReferralsModalPartner(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {refBusinesses.length === 0 && refPros.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No businesses or professionals have registered with code <span className="font-mono font-bold text-purple-300">{pCode}</span> yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {refBusinesses.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-blue-400">
                        Onboarded Businesses ({refBusinesses.length})
                      </h4>
                      <div className="space-y-2">
                        {refBusinesses.map((b: any) => (
                          <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="font-bold text-white block">{b.name_en}</span>
                              <span className="text-[11px] text-slate-400">{b.phone} • {b.area || 'Kurnool'}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${b.paymentStatus === 'paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                              {b.paymentStatus || 'free'} ({b.planId || 'basic'})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {refPros.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-teal-400">
                        Onboarded Professionals ({refPros.length})
                      </h4>
                      <div className="space-y-2">
                        {refPros.map((p: any) => (
                          <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="font-bold text-white block">{p.fullName}</span>
                              <span className="text-[11px] text-slate-400">{p.category} • {p.phone}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.paymentStatus === 'paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                              {p.paymentStatus || 'free'} ({p.planId || 'basic'})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ─── MODAL: PROCESS PARTNER PAYOUT ─── */}
      {payoutModalPartner && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-white">Process Partner Payout (UPI)</h3>
              </div>
              <button
                onClick={() => setPayoutModalPartner(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-800/40 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Partner:</span>
                  <span className="font-bold text-white text-sm">{payoutModalPartner.fullName || payoutModalPartner.phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Mobile:</span>
                  <span className="font-mono text-slate-200">{payoutModalPartner.phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Transfer UPI ID:</span>
                  <span className="font-mono text-emerald-400 font-black text-sm">{payoutModalPartner.upiId}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-purple-800/40">
                  <span className="text-slate-400 font-bold">Payout Amount Due:</span>
                  <span className="font-mono text-amber-400 font-black text-base">
                    ₹{payoutModalPartner.pendingCommission || 0}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 space-y-1">
                <span className="font-bold block">Manual Payout Instructions:</span>
                <p className="text-[11px] leading-relaxed">
                  1. Open PhonePe, Google Pay, or Paytm on your mobile.<br />
                  2. Send ₹{payoutModalPartner.pendingCommission || 0} directly to <strong>{payoutModalPartner.upiId}</strong>.<br />
                  3. Copy the 12-digit Bank UTR / Reference ID from payment receipt and paste below.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Bank UTR / Transaction Reference Number *
                </label>
                <input
                  type="text"
                  value={payoutUtr}
                  onChange={(e) => setPayoutUtr(e.target.value)}
                  placeholder="e.g. 430512849021 (12 digits)"
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-sm outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalPartner(null)}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={processingPayout || !payoutUtr.trim() || (payoutModalPartner?.pendingCommission || 0) <= 0}
                  onClick={async () => {
                    if (!payoutModalPartner) return;
                    setProcessingPayout(true);
                    try {
                      const due = payoutModalPartner.pendingCommission || 0;
                      const paidIso = new Date().toISOString();
                      const cleanUtr = payoutUtr.trim();
                      await updateDoc(doc(db, 'partners', payoutModalPartner.id), {
                        payoutStatus: 'paid',
                        lastPayoutUtr: cleanUtr,
                        lastPayoutAt: paidIso,
                        earnedCommission: increment(due),
                        pendingCommission: increment(-due),
                      });
                      // Also mark all unpaid partner_ledger entries for this partner as paid
                      try {
                        const ledgerSnap = await getDocs(
                          query(collection(db, 'partner_ledger'), where('partnerUid', '==', payoutModalPartner.id), limit(100))
                        );
                        await Promise.all(
                          ledgerSnap.docs
                            .filter((d) => d.data()?.status === 'pending_payout')
                            .map((d) =>
                              updateDoc(doc(db, 'partner_ledger', d.id), {
                                status: 'paid',
                                payoutUtr: cleanUtr,
                                paidAt: paidIso,
                              })
                            )
                        );
                      } catch (ledgerErr) {
                        console.warn('Partner ledger status sync warning:', ledgerErr);
                      }
                      setToast(`₹${due} marked as PAID with UTR ${cleanUtr}`);
                      await logAdminAction(
                        'payout_paid',
                        'partner',
                        payoutModalPartner.id,
                        `Commission ₹${due} paid to UPI: ${payoutModalPartner.upiId} (UTR: ${payoutUtr.trim()})`,
                        payoutModalPartner.fullName || payoutModalPartner.phone
                      );
                      setPayoutModalPartner(null);
                      setPayoutUtr('');
                      await loadData();
                    } catch (e: any) {
                      alert('Error: ' + e.message);
                    } finally {
                      setProcessingPayout(false);
                    }
                  }}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition"
                >
                  {processingPayout ? 'Recording Payout...' : 'Confirm & Mark Paid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
          {/* ─── TAB: DPDP ACCOUNT DELETION REQUESTS ─── */}
          {activeTab === 'deletion_requests' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-900/40 via-red-900/30 to-slate-900 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-black uppercase tracking-wider mb-2">
                    <Trash2 className="w-3.5 h-3.5" />
                    DPDP Act 2023 &amp; Google Play Erasure
                  </div>
                  <h2 className="text-xl font-black text-white">Account Deletion Requests</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Review and fulfill user account &amp; data deletion requests within 7 days.
                  </p>
                </div>
                <button
                  onClick={loadData}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-2 self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {deletionRequestsList.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
                  <p className="text-sm font-bold text-slate-300">No Account Deletion Requests</p>
                  <p className="text-xs text-slate-500 mt-1">All user data erasure requests will appear here.</p>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950/70 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-4">User / Contact</th>
                          <th className="p-4">Reason</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {deletionRequestsList.map((req: any) => (
                          <tr key={req.id} className="hover:bg-slate-800/40">
                            <td className="p-4">
                              <div className="font-bold text-white">
                                {req.name || req.identifier || req.email || 'User'}
                              </div>
                              <div className="text-slate-400 font-mono text-[11px]">
                                {req.identifier || req.phone || req.email || req.userId || '—'}
                                {req.accountType ? ` • ${req.accountType}` : ''}
                              </div>
                            </td>
                            <td className="p-4 text-slate-300 max-w-xs">{req.reason || 'User requested account erasure'}</td>
                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                  req.status === 'completed'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : req.status === 'rejected'
                                    ? 'bg-slate-700 text-slate-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {req.status || 'pending'}
                              </span>
                            </td>
                            <td className="p-4 text-right space-x-2 whitespace-nowrap">
                              {req.status !== 'completed' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const contactLabel = req.identifier || req.phone || req.email || req.id;
                                    if (!confirm(`Permanently erase Firebase Auth & Firestore data for "${contactLabel}" and mark completed?`)) {
                                      return;
                                    }
                                    try {
                                      const idToken = await auth.currentUser?.getIdToken();
                                      if (!idToken) {
                                        alert('Admin session expired. Please re-sign in.');
                                        return;
                                      }
                                      const res = await fetch('/api/account/delete', {
                                        method: 'POST',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          Authorization: `Bearer ${idToken}`,
                                        },
                                        body: JSON.stringify({
                                          requestId: req.id,
                                          targetUid: req.userId || '',
                                          identifier: req.identifier || req.email || req.phone || '',
                                        }),
                                      });
                                      const data = await res.json().catch(() => ({}));
                                      if (!res.ok || !data?.success) {
                                        throw new Error(data?.error || 'Server deletion failed');
                                      }
                                      await logAdminAction(
                                        'deletion_completed',
                                        'user',
                                        req.id,
                                        `Erased ${data.deletedDocsCount || 0} docs & completed request for ${contactLabel}`,
                                        contactLabel
                                      );
                                      setDeletionRequestsList((prev) =>
                                        prev.map((d) => (d.id === req.id ? { ...d, status: 'completed' } : d))
                                      );
                                      setToast(`Account erased (${data.deletedDocsCount || 0} docs) & marked Completed!`);
                                    } catch (err: any) {
                                      alert('Deletion failed: ' + (err?.message || err));
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition"
                                >
                                  Erase &amp; Complete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── TAB: ACTIVITY LOGS & AUDIT TRAIL ─── */}
          {activeTab === 'activity_logs' && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-900/40 via-blue-900/30 to-slate-900 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] font-black uppercase tracking-wider mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Security & Action Trail
                  </div>
                  <h2 className="text-xl font-black text-white">Administrator Activity Logs</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Immutable audit log of all administrative actions, updates, verifications, broadcasts, and payouts.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={loadData}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Logs</span>
                  </button>
                </div>
              </div>

              {/* Filter Row */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search logs by action, admin, target..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-xs text-slate-400 font-bold">Filter:</span>
                  <select
                    value={logFilterAction}
                    onChange={(e) => setLogFilterAction(e.target.value)}
                    className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white outline-none"
                  >
                    <option value="all">All Actions</option>
                    <option value="admin_login">Admin Logins</option>
                    <option value="verify_business">Verifications</option>
                    <option value="update_tier">Tier Updates</option>
                    <option value="broadcast_push">Push Broadcasts</option>
                    <option value="payout_paid">Partner Payouts</option>
                    <option value="delete">Deletions</option>
                  </select>
                </div>
              </div>

              {/* Logs Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="py-3.5 px-4">Timestamp (IST)</th>
                        <th className="py-3.5 px-4">Admin Email</th>
                        <th className="py-3.5 px-4">Action</th>
                        <th className="py-3.5 px-4">Target Type</th>
                        <th className="py-3.5 px-4">Item Name / ID</th>
                        <th className="py-3.5 px-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-200">
                      {filteredAuditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-500">
                            No administrative logs recorded yet. All actions will stream live here.
                          </td>
                        </tr>
                      ) : (
                        filteredAuditLogs.slice(0, getVisibleCount('activity_logs')).map((log) => {
                            const dateStr = log.timestamp?.toDate
                              ? log.timestamp.toDate().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                              : log.timestamp instanceof Date
                              ? log.timestamp.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                              : typeof log.timestamp === 'string'
                              ? new Date(log.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                              : 'Just now';

                            const isLogin = log.action === 'admin_login';
                            const isDelete = log.action === 'delete';
                            const isBroadcast = log.action === 'broadcast_push';
                            const isPayout = log.action === 'payout_paid';

                            return (
                              <tr key={log.id} className="hover:bg-slate-800/30 transition">
                                <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                                  {dateStr}
                                </td>
                                <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                                  {log.adminEmail}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                      isLogin
                                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                        : isDelete
                                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                        : isBroadcast
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                        : isPayout
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                        : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                    }`}
                                  >
                                    {log.action}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-400 capitalize">
                                  {log.targetType}
                                </td>
                                <td className="py-3 px-4 font-bold text-white whitespace-normal break-words max-w-[220px]">
                                  {log.targetName || log.targetId || '-'}
                                </td>
                                <td className="py-3 px-4 text-slate-300 whitespace-normal break-words min-w-[240px]">
                                  {log.details}
                                </td>
                              </tr>
                            );
                          })
                      )}
                    </tbody>
                  </table>
                </div>
                {(filteredAuditLogs.length > getVisibleCount('activity_logs') || hasMoreServer.activity_logs) && (
                  <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
                    <span className="text-xs text-slate-400">
                      Showing {Math.min(getVisibleCount('activity_logs'), filteredAuditLogs.length)} loaded logs
                    </span>
                    <button
                      type="button"
                      disabled={loadingMoreKey === 'activity_logs'}
                      onClick={() => loadMoreRows('activity_logs')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {loadingMoreKey === 'activity_logs' ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Universal Server-Cursor Load More Footer for Paginated Admin Tabs */}
          {['news', 'house_rentals', 'notifications', 'partners', 'deletion_requests', 'reported_content'].includes(activeTab) &&
            hasMoreServer[activeTab] && (
              <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/80 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Loaded {ADMIN_PAGE_SIZE} per page to keep Firebase reads minimal ({overviewCounts[activeTab] ?? 'more'} total)
                </span>
                <button
                  type="button"
                  disabled={loadingMoreKey === activeTab}
                  onClick={() => loadMoreRows(activeTab)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                >
                  {loadingMoreKey === activeTab ? 'Loading...' : `Load More (+${ADMIN_PAGE_SIZE})`}
                </button>
              </div>
            )}
        </div>
      </main>



      {/* ─── MODAL: POST OFFICIAL NEWS (ADMIN) ─────────────────────────────── */}
      {showPostNewsModal && (() => {
        newsModalOpenRef.current = true;
        const closeNewsModal = () => {
          newsModalOpenRef.current = false;
          setShowPostNewsModal(false);
        };
        return (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-black text-white">Post Official City News</h3>
              <button onClick={closeNewsModal} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (uploadingNewsVideo || uploadingNewsImage) {
                  alert('Please wait for your media upload to finish before publishing.');
                  return;
                }
                if (!adminNewsForm.title_en.trim() || !adminNewsForm.summary_en.trim()) {
                  alert('Please fill Headline and Summary.');
                  return;
                }
                if (adminNewsForm.mediaType === 'video' && !adminNewsForm.videoUrl.trim() && !adminNewsForm.youtubeUrl.trim()) {
                  alert('Please upload a video file or paste a YouTube link (or switch to Image / Text Only).');
                  return;
                }
                setPostingAdminNews(true);
                try {
                  const bodyText = adminNewsForm.summary_en.trim();
                  const todayStr = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
                  const isVideoPost = adminNewsForm.mediaType === 'video' && Boolean(adminNewsForm.videoUrl.trim() || adminNewsForm.youtubeUrl.trim());
                  const payload: Record<string, any> = {
                    title_en: adminNewsForm.title_en.trim(),
                    title_te: adminNewsForm.title_te.trim() || adminNewsForm.title_en.trim(),
                    content_en: bodyText,
                    content_te: bodyText,
                    summary_en: bodyText,
                    summary_te: bodyText,
                    category: adminNewsForm.category,
                    area: 'Kurnool',
                    publishedAt: todayStr,
                    source: adminNewsForm.source.trim() || 'Kurnool One News Desk',
                    imageUrl: (isVideoPost ? (adminNewsForm.videoThumbnailUrl.trim() || adminNewsForm.imageUrl.trim()) : adminNewsForm.imageUrl.trim()) || '',
                    mediaType: isVideoPost ? 'video' : 'image',
                    status: 'published',
                    isBreaking: true,
                    createdAt: serverTimestamp(),
                  };
                  if (isVideoPost) {
                    if (adminNewsForm.videoUrl.trim()) payload.videoUrl = adminNewsForm.videoUrl.trim();
                    if (adminNewsForm.youtubeUrl.trim()) payload.youtubeUrl = adminNewsForm.youtubeUrl.trim();
                    if (adminNewsForm.videoThumbnailUrl.trim()) payload.videoThumbnailUrl = adminNewsForm.videoThumbnailUrl.trim();
                    payload.videoAspectRatio = adminNewsForm.videoAspectRatio;
                  }
                  const res = await addDoc(collection(db, 'news'), payload);
                  await logAdminAction('publish_news', 'news', res.id, `Published ${isVideoPost ? 'video ' : ''}news: ${adminNewsForm.title_en.trim()}`, adminNewsForm.title_en.trim());
                  setToast(isVideoPost ? 'Official video news published live!' : 'Official news published live!');
                  setAdminNewsForm({
                    title_en: '',
                    title_te: '',
                    summary_en: '',
                    category: 'Civic',
                    source: 'Kurnool One News Desk',
                    mediaType: 'image',
                    imageUrl: '',
                    videoUrl: '',
                    videoThumbnailUrl: '',
                    videoAspectRatio: '9:16',
                    youtubeUrl: '',
                  });
                  setShowPostNewsModal(false);
                  loadTabData('news', false);
                } catch (err: any) {
                  alert('Failed to publish news: ' + (err?.message || err));
                } finally {
                  setPostingAdminNews(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 font-bold mb-1">Headline (English) *</label>
                <input
                  type="text"
                  required
                  value={adminNewsForm.title_en}
                  onChange={(e) => setAdminNewsForm({ ...adminNewsForm, title_en: e.target.value })}
                  placeholder="e.g. New Traffic Guidelines at Raj Vihar Center"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Headline (Telugu - Optional)</label>
                <input
                  type="text"
                  value={adminNewsForm.title_te}
                  onChange={(e) => setAdminNewsForm({ ...adminNewsForm, title_te: e.target.value })}
                  placeholder="Optional Telugu headline"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category</label>
                  <select
                    value={adminNewsForm.category}
                    onChange={(e) => setAdminNewsForm({ ...adminNewsForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  >
                    <option value="Civic">Civic</option>
                    <option value="Development">Development</option>
                    <option value="Traffic">Traffic</option>
                    <option value="Culture & Tourism">Culture &amp; Tourism</option>
                    <option value="Energy">Energy</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Source</label>
                  <input
                    type="text"
                    value={adminNewsForm.source}
                    onChange={(e) => setAdminNewsForm({ ...adminNewsForm, source: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">News Summary / Body *</label>
                <textarea
                  rows={4}
                  required
                  value={adminNewsForm.summary_en}
                  onChange={(e) => setAdminNewsForm({ ...adminNewsForm, summary_en: e.target.value })}
                  placeholder="Write the full Kurnool news update..."
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>
              {/* Admin Media Mode Selector: Image (Existing) OR Video (Admin Only) */}
              <div className="space-y-3 pt-1">
                <label className="block text-slate-400 font-bold">Media Type (Admin Only Video Support)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdminNewsForm({ ...adminNewsForm, mediaType: 'image' })}
                    className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer ${
                      adminNewsForm.mediaType === 'image'
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    🖼️ Image / Text Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminNewsForm({ ...adminNewsForm, mediaType: 'video' })}
                    className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      adminNewsForm.mediaType === 'video'
                        ? 'bg-purple-600 text-white border-purple-500'
                        : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Video / Reel (Admin)</span>
                  </button>
                </div>

                {adminNewsForm.mediaType === 'image' ? (
                  <div className="space-y-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-400 font-bold">Image Upload or URL (Optional)</label>
                      <label className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 font-bold cursor-pointer">
                        {uploadingNewsImage ? 'Uploading...' : '+ Upload Image'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          disabled={uploadingNewsImage}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingNewsImage(true);
                            try {
                              const url = await uploadAdminNewsImage(f);
                              setAdminNewsForm((prev) => ({ ...prev, imageUrl: url }));
                              setToast('News image uploaded!');
                            } catch (err: any) {
                              alert(err?.message || 'Image upload failed');
                            } finally {
                              setUploadingNewsImage(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="url"
                      value={adminNewsForm.imageUrl}
                      onChange={(e) => setAdminNewsForm({ ...adminNewsForm, imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-3 p-3.5 rounded-2xl bg-purple-950/20 border border-purple-800/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-purple-200 font-bold">Upload Video (MP4 / WebM • Max 25MB)</span>
                      <label className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer">
                        {uploadingNewsVideo ? `Uploading ${newsVideoProgress}%` : '+ Choose Video File'}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="hidden"
                          disabled={uploadingNewsVideo}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            // Auto-detect video aspect ratio (9:16 Reel vs 16:9 Landscape vs 1:1 Square)
                            try {
                              const probeUrl = URL.createObjectURL(f);
                              const vid = document.createElement('video');
                              vid.preload = 'metadata';
                              vid.onloadedmetadata = () => {
                                const w = vid.videoWidth;
                                const h = vid.videoHeight;
                                URL.revokeObjectURL(probeUrl);
                                if (w && h) {
                                  const ratio = w / h;
                                  const detected: '9:16' | '16:9' | '1:1' = ratio < 0.85 ? '9:16' : ratio > 1.2 ? '16:9' : '1:1';
                                  setAdminNewsForm((prev) => ({ ...prev, videoAspectRatio: detected }));
                                }
                              };
                              vid.onerror = () => {
                                URL.revokeObjectURL(probeUrl);
                              };
                              vid.src = probeUrl;
                            } catch {}
                            setUploadingNewsVideo(true);
                            setNewsVideoProgress(0);
                            try {
                              const url = await uploadAdminNewsVideo(f, (pct) => setNewsVideoProgress(pct));
                              if (newsModalOpenRef.current) {
                                setAdminNewsForm((prev) => ({ ...prev, videoUrl: url }));
                                setToast('Video uploaded successfully!');
                              }
                            } catch (err: any) {
                              alert(err?.message || 'Video upload failed');
                            } finally {
                              setUploadingNewsVideo(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>

                    {uploadingNewsVideo && (
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-purple-500 transition-all" style={{ width: `${newsVideoProgress}%` }} />
                      </div>
                    )}

                    {adminNewsForm.videoUrl && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-700/50 text-emerald-300">
                        <span className="truncate">✓ Video ready ({adminNewsForm.videoAspectRatio})</span>
                        <button
                          type="button"
                          onClick={() => setAdminNewsForm((prev) => ({ ...prev, videoUrl: '' }))}
                          className="text-rose-400 font-bold shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Video Format / Aspect Ratio</label>
                      <div className="grid grid-cols-3 gap-2">
                        {([
                          { id: '9:16', label: '📱 9:16 Reel' },
                          { id: '16:9', label: '🖥️ 16:9 Wide' },
                          { id: '1:1', label: '⬜ 1:1 Square' },
                        ] as const).map((ar) => (
                          <button
                            key={ar.id}
                            type="button"
                            onClick={() => setAdminNewsForm({ ...adminNewsForm, videoAspectRatio: ar.id })}
                            className={`py-1.5 px-2 rounded-lg font-bold border cursor-pointer ${
                              adminNewsForm.videoAspectRatio === ar.id
                                ? 'bg-purple-600 text-white border-purple-400'
                                : 'bg-slate-950 text-slate-400 border-slate-700'
                            }`}
                          >
                            {ar.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Or YouTube / Shorts Link (Optional — ₹0 Storage Cost for Long Videos)</label>
                      <input
                        type="url"
                        value={adminNewsForm.youtubeUrl}
                        onChange={(e) => setAdminNewsForm({ ...adminNewsForm, youtubeUrl: e.target.value })}
                        placeholder="https://youtube.com/shorts/... or https://youtu.be/..."
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-slate-400 font-bold">Poster Thumbnail Image (Recommended)</label>
                        <label className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 font-bold cursor-pointer">
                          {uploadingNewsImage ? 'Uploading...' : '+ Upload Poster'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingNewsImage}
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              setUploadingNewsImage(true);
                              try {
                                const url = await uploadAdminNewsImage(f);
                                setAdminNewsForm((prev) => ({ ...prev, videoThumbnailUrl: url, imageUrl: url }));
                                setToast('Poster thumbnail uploaded!');
                              } catch (err: any) {
                                alert(err?.message || 'Poster upload failed');
                              } finally {
                                setUploadingNewsImage(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="url"
                        value={adminNewsForm.videoThumbnailUrl}
                        onChange={(e) => setAdminNewsForm({ ...adminNewsForm, videoThumbnailUrl: e.target.value })}
                        placeholder="Poster image URL (prevents unnecessary video bandwidth in feed)"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeNewsModal}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingAdminNews || uploadingNewsVideo || uploadingNewsImage}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl disabled:opacity-50"
                >
                  {uploadingNewsVideo
                    ? `Uploading Video ${newsVideoProgress}%...`
                    : uploadingNewsImage
                    ? 'Uploading Image...'
                    : postingAdminNews
                    ? 'Publishing...'
                    : 'Publish Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* ─── MODAL: HOW TO CREATE ADMIN EMAIL & PASSWORD ─────────────────── */}
      {showAdminHelpModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-white">Create Your Admin Login</h3>
              </div>
              <button
                onClick={() => setShowAdminHelpModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <p className="leading-relaxed">
                You can create a permanent Admin account using your personal email and password directly in Firebase Authentication:
              </p>

              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="font-black text-blue-400 block">Step 1: Open Firebase Console</span>
                  <p className="text-slate-400 text-[11px]">
                    Go to <a href="https://console.firebase.google.com" target="_blank" className="text-blue-400 underline font-mono">console.firebase.google.com</a> and select project <strong>kurnool-kaburlu</strong>.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="font-black text-blue-400 block">Step 2: Add User in Authentication</span>
                  <p className="text-slate-400 text-[11px]">
                    Click <strong>Authentication</strong> on left menu &rarr; click <strong>Users</strong> tab &rarr; click <strong>"Add user"</strong> button.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="font-black text-blue-400 block">Step 3: Enter Your Email & Password</span>
                  <p className="text-slate-400 text-[11px]">
                    Type your desired admin email (e.g. <code>admin@kurnoolone.com</code>) and set your secure password, then click <strong>Add user</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px]">
                ✓ Once created, you can immediately log into this Admin Console using those exact credentials!
              </div>
            </div>

            <button
              onClick={() => setShowAdminHelpModal(false)}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl shadow transition"
            >
              Got It, Return to Login
            </button>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD CATEGORY ─────────────────────────────────────────── */}
      {showAddCatModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-black text-white">Add New Platform Category</h3>
              <button
                onClick={() => setShowAddCatModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={newCatForm.name_en}
                    onChange={(e) => setNewCatForm({ ...newCatForm, name_en: e.target.value })}
                    placeholder="e.g. Solar Energy"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category Name (తెలుగు)</label>
                  <input
                    type="text"
                    value={newCatForm.name_te}
                    onChange={(e) => setNewCatForm({ ...newCatForm, name_te: e.target.value })}
                    placeholder="ఉదా: సోలార్ విద్యుత్"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Unique ID (Optional)</label>
                  <input
                    type="text"
                    value={newCatForm.id}
                    onChange={(e) => setNewCatForm({ ...newCatForm, id: e.target.value })}
                    placeholder="e.g. solar_energy"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Brand Theme Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newCatForm.color}
                      onChange={(e) => setNewCatForm({ ...newCatForm, color: e.target.value })}
                      className="w-9 h-9 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                    />
                    <input
                      type="text"
                      value={newCatForm.color}
                      onChange={(e) => setNewCatForm({ ...newCatForm, color: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">
                  Subcategories (Comma Separated)
                </label>
                <textarea
                  rows={2}
                  value={newCatForm.subcategories}
                  onChange={(e) => setNewCatForm({ ...newCatForm, subcategories: e.target.value })}
                  placeholder="e.g. Rooftop Solar, Solar Water Heaters, Inverters, Battery Dealers"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCatModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black"
                >
                  Save to Firestore
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD SUBCATEGORY ───────────────────────────────────────── */}
      {showAddSubcatModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-sm font-black text-white">
              Add Subcategory to {categoriesList.find(c => c.id === showAddSubcatModal)?.name_en}
            </h3>
            <div>
              <label className="block text-slate-400 font-bold mb-1">Subcategory Name (English) *</label>
              <input
                type="text"
                value={newSubcatName}
                onChange={(e) => setNewSubcatName(e.target.value)}
                placeholder="e.g. Home Delivery"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-slate-400 font-bold mb-1">Subcategory Name (తెలుగు)</label>
              <input
                type="text"
                value={newSubcatNameTe}
                onChange={(e) => setNewSubcatNameTe(e.target.value)}
                placeholder="ఉదా: హోమ్ డెలివరీ"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddSubcatModal(null)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAddSubcategory(showAddSubcatModal)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black"
              >
                Add Subcategory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD / EDIT PLACE ──────────────────────────────────────── */}
      {showPlaceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-3xl p-6 sm:p-8 my-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-black text-white">
                {editingPlace ? 'Edit Place Record' : 'Add New Place / Attraction'}
              </h3>
              <button
                onClick={() => setShowPlaceModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlace} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Place Type</label>
                  <select
                    value={placeForm.type}
                    onChange={(e) => setPlaceForm({ ...placeForm, type: e.target.value as any })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  >
                    <option value="landmark">Landmark / Fort</option>
                    <option value="tourist">Tourist Destination</option>
                    <option value="park">Garden / Park</option>
                    <option value="temple">Temple (హిందూ దేవాలయం)</option>
                    <option value="masjid">Masjid (మసీదు)</option>
                    <option value="church">Church (చర్చి)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Entry Fee</label>
                  <input
                    type="text"
                    value={placeForm.entryFee}
                    onChange={(e) => setPlaceForm({ ...placeForm, entryFee: e.target.value })}
                    placeholder="e.g. Free, ₹20"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Name (English)</label>
                  <input
                    type="text"
                    value={placeForm.name_en}
                    onChange={(e) => setPlaceForm({ ...placeForm, name_en: e.target.value })}
                    placeholder="e.g. Konda Reddy Buruju"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Name (తెలుగు)</label>
                  <input
                    type="text"
                    value={placeForm.name_te}
                    onChange={(e) => setPlaceForm({ ...placeForm, name_te: e.target.value })}
                    placeholder="ఉదా: కొండారెడ్డి బురుజు"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Address & Area</label>
                <input
                  type="text"
                  value={placeForm.address}
                  onChange={(e) => setPlaceForm({ ...placeForm, address: e.target.value })}
                  placeholder="e.g. Old City, Kurnool 518001"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">
                  Location / Map Link (for Get Directions)
                </label>
                <input
                  type="url"
                  value={placeForm.mapUrl || ''}
                  onChange={(e) => setPlaceForm({ ...placeForm, mapUrl: e.target.value })}
                  placeholder="Paste Google Maps share link (e.g. https://maps.app.goo.gl/...)"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Visiting Timings</label>
                  <input
                    type="text"
                    value={placeForm.timings}
                    onChange={(e) => setPlaceForm({ ...placeForm, timings: e.target.value })}
                    placeholder="e.g. 09:00 AM - 06:00 PM"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Dress Code / Rules</label>
                  <input
                    type="text"
                    value={placeForm.dressCodeRules}
                    onChange={(e) => setPlaceForm({ ...placeForm, dressCodeRules: e.target.value })}
                    placeholder="e.g. Modest attire, photography rules"
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Best Time to Visit</label>
                <input
                  type="text"
                  value={placeForm.bestTimeToVisit}
                  onChange={(e) => setPlaceForm({ ...placeForm, bestTimeToVisit: e.target.value })}
                  placeholder="e.g. Morning & Evening, Friday Prayers, Sunday Mass"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={placeForm.description_en}
                  onChange={(e) => setPlaceForm({ ...placeForm, description_en: e.target.value })}
                  placeholder="Historic significance and visitor guide..."
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-400 font-bold">Photos & Gallery</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer transition">
                    {uploadingPlacePhoto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPlacePhoto}
                      onChange={handleUploadPlacePhoto}
                      className="hidden"
                    />
                  </label>
                </div>
                {placeForm.photos ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {placeForm.photos.split('\n').filter(Boolean).map((photoUrl, pIdx) => (
                        <div key={pIdx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 group">
                          <img src={photoUrl} alt="Place" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const remaining = placeForm.photos.split('\n').filter(Boolean).filter((_, i) => i !== pIdx).join('\n');
                              setPlaceForm({ ...placeForm, photos: remaining });
                            }}
                            className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 rounded-full text-white text-[10px] font-bold flex items-center justify-center opacity-80 hover:opacity-100"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-500 block">
                    No photos uploaded yet. Click Upload Photo above to add images from device.
                  </span>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPlaceModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black"
                >
                  Save Place
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: DELETE CONFIRMATION ──────────────────────────────────── */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-black text-white">Confirm Deletion</h4>
              <p className="text-xs text-slate-400 mt-1">
                Are you sure you want to delete <span className="text-white font-bold">&ldquo;{deleteConfirmModal.title}&rdquo;</span>?
              </p>
              {deleteConfirmModal.phone && (
                <p className="text-[11px] text-amber-400 mt-2 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                  Phone number ({deleteConfirmModal.phone}) will be released in the registration index.
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                className="py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs shadow-md"
              >
                Delete Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: MANUAL SUBSCRIPTION GRANT / UPGRADE ───────────────────── */}
      {manualSubModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-white">Assign Subscription Plan</h4>
                  <p className="text-[11px] text-slate-400">Manual administrative grant or offline payment recording</p>
                </div>
              </div>
              <button
                onClick={() => setManualSubModal(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400">Target Listing:</div>
              <div className="text-sm font-bold text-white">{manualSubModal.entityName}</div>
              <div className="text-[10px] text-slate-500 font-mono uppercase">
                {manualSubModal.entityType} • ID: {manualSubModal.entityId} {manualSubModal.phone ? `• 📞 ${manualSubModal.phone}` : ''}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Select Subscription Tier</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubPlanChoice('premium');
                      setSubExpiryDays(365);
                    }}
                    className={`p-3 rounded-xl border text-left transition ${
                      subPlanChoice === 'premium'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="block font-black text-xs">👑 Premium (1 Year)</span>
                    <span className="block text-[10px] text-slate-400 mt-0.5">365 Days • Top Rank & Checkmark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubPlanChoice('standard');
                      setSubExpiryDays(180);
                    }}
                    className={`p-3 rounded-xl border text-left transition ${
                      subPlanChoice === 'standard'
                        ? 'bg-blue-500/20 border-blue-500 text-blue-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="block font-black text-xs">🛡️ Standard (6 Mo)</span>
                    <span className="block text-[10px] text-slate-400 mt-0.5">180 Days • Blue Checkmark</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Duration (Days from Today)</label>
                <input
                  type="number"
                  value={subExpiryDays}
                  onChange={(e) => setSubExpiryDays(Number(e.target.value) || 30)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
                <span className="text-[10px] text-slate-500 block mt-1">
                  Expires on: {new Date(Date.now() + subExpiryDays * 86400000).toISOString().split('T')[0]}
                </span>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Reason / Payment Reference (UTR / Offline Note)</label>
                <input
                  type="text"
                  placeholder="e.g. Cash Paid at Office, Cashfree UTR 487291, Promotional Grant"
                  value={subPaymentRef}
                  onChange={(e) => setSubPaymentRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setManualSubModal(null)}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={grantingSub}
                onClick={executeManualSubscription}
                className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                {grantingSub ? 'Applying...' : 'Grant Subscription'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
