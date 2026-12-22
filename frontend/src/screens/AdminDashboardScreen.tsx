import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  FlatList, ActivityIndicator, Alert, RefreshControl, Image, Linking,
  Modal, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getAdminStats, fetchPendingPromotions, fetchFeedPosts,
  updatePostStatus, deletePost, fetchReportedPosts, dismissPostReports,
  fetchAllUsers, banUser, changeUserRole, grantRoleWithAudit,
} from '../services/firestoreService';
import { fetchNews, createNews, deleteNews, NewsItem } from '../services/directoryService';
import { auth, db } from '../config/firebase';
import { collection, query, where, getDocs, updateDoc, doc, orderBy, limit, deleteDoc } from 'firebase/firestore';

type Tab = 'overview' | 'businesses' | 'promotions' | 'posts' | 'reports' | 'users' | 'news' | 'marketplace' | 'grants';

export default function AdminDashboardScreen({ navigation }: any) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loading, setLoading]     = useState(true);
  const [stats, setStats]         = useState<any>(null);
  const [data, setData]           = useState<any[]>([]);
  const [roleModalUser, setRoleModalUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState('user');

  useEffect(() => {
    const checkRole = async () => {
      const u = await AsyncStorage.getItem('user');
      if (u) setCurrentUserRole(JSON.parse(u).role || 'user');
    };
    checkRole();
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const res = await getAdminStats();
        setStats(res);
      } else if (activeTab === 'businesses') {
        const snap = await getDocs(query(collection(db, 'businesses'), where('status', '==', 'pending_approval'), limit(50)));
        setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } else if (activeTab === 'promotions') {
        const snap = await getDocs(query(collection(db, 'promotions'), limit(50)));
        setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } else if (activeTab === 'posts') {
        const res = await fetchFeedPosts();
        setData(res);
      } else if (activeTab === 'reports') {
        const snap = await getDocs(query(collection(db, 'reports'), limit(50)));
        const items = snap.docs
          .map(d => ({ id: d.id, ...d.data() } as any))
          .filter(r => r.status !== 'dismissed' && r.status !== 'resolved')
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setData(items);
      } else if (activeTab === 'users') {
        const res = await fetchAllUsers();
        setData(res);
      } else if (activeTab === 'news') {
        const snap = await getDocs(query(collection(db, 'news'), limit(50)));
        const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        items.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setData(items);
      } else if (activeTab === 'marketplace') {
        const snap = await getDocs(query(collection(db, 'marketplace'), limit(50)));
        setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } else if (activeTab === 'grants') {
        const snap = await getDocs(query(collection(db, 'admin_access_grants'), orderBy('createdAt', 'desc'), limit(50)));
        setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to fetch data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleBusinessAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      await updateDoc(doc(db, 'businesses', id), {
        status: action === 'approve' ? 'published' : 'suspended',
        verificationBadge: action === 'approve' ? 'verified_business' : 'none',
      });
      Alert.alert('Success', `Business ${action === 'approve' ? 'Approved & Published' : 'Rejected'}`);
      fetchData();
    } catch {
      Alert.alert('Error', 'Action failed');
    }
  };

  const handlePromotion = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'promotions', id), {
        status: status === 'approved' ? 'active' : 'rejected',
      });
      Alert.alert('Success', `Promotion ${status}`);
      fetchData();
    } catch { Alert.alert('Error', 'Action failed'); }
  };

  const handleDeletePost = async (id: string) => {
    Alert.alert('Delete Post', 'Are you sure you want to remove this post?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deletePost(id);
          fetchData();
        } catch { Alert.alert('Error', 'Deletion failed'); }
      }},
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Log out of the admin panel?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => {
        await auth.signOut();
        await AsyncStorage.clear();
        navigation.reset({ index: 0, routes: [{ name: 'MobileFirebaseLogin' }] });
      }},
    ]);
  };

  const renderOverview = () => (
    <ScrollView className="flex-1 p-4" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchData} />}>
      <View className="flex-row flex-wrap justify-between">
        {[
          { label: 'Total Users',    value: stats?.total_users,        icon: 'people',    color: '#3B82F6' },
          { label: 'Total Posts',    value: stats?.total_posts,        icon: 'newspaper', color: '#10B981' },
          { label: 'Pending Promo',  value: stats?.pending_promotions, icon: 'megaphone', color: '#F59E0B' },
          { label: 'Reports',        value: stats?.total_reports,      icon: 'flag',      color: '#EF4444' },
        ].map((item, i) => (
          <View key={i} className="w-[48%] bg-white p-6 rounded-3xl mb-4 shadow-sm border border-gray-100">
            <Ionicons name={item.icon as any} size={24} color={item.color} />
            <Text className="text-3xl font-black text-gray-900 mt-2">{item.value ?? 0}</Text>
            <Text className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1">{item.label}</Text>
          </View>
        ))}
      </View>
      <View className="mt-6 bg-blue-50 p-6 rounded-3xl border border-blue-100">
        <Text className="text-blue-900 font-bold text-lg mb-2">Platform Health Check</Text>
        <Text className="text-blue-700 text-sm mb-4">
          Everything is running on Firebase. There are {stats?.pending_promotions ?? 0} promotion requests waiting.
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: '#2563EB', paddingVertical: 12, borderRadius: 12, alignItems: 'center' }}
          onPress={() => setActiveTab('news')}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Manage News & Announcements</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderPromotions = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-4 rounded-3xl mb-4 shadow-sm border border-gray-100">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="font-bold text-lg flex-1 mr-2" numberOfLines={1}>{item.title_en}</Text>
            <View className="bg-blue-100 px-3 py-1 rounded-full">
              <Text className="text-blue-700 text-[10px] font-bold uppercase">Pending</Text>
            </View>
          </View>
          <Text className="text-gray-600 text-sm mb-4" numberOfLines={2}>{item.content_en}</Text>
          <View className="flex-row gap-3">
            <TouchableOpacity onPress={() => handlePromotion(item.id, 'approved')} className="flex-1 bg-green-500 py-3 rounded-2xl items-center">
              <Text className="text-white font-bold">Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handlePromotion(item.id, 'rejected')} className="flex-1 bg-red-50 py-3 rounded-2xl items-center border border-red-100">
              <Text className="text-red-500 font-bold">Reject</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={<Text className="text-center mt-20 text-gray-400">No pending promotions</Text>}
    />
  );

  const renderModeration = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-3 rounded-2xl mb-3 flex-row items-center border border-gray-100">
          {item.media_url ? (
            <Image source={{ uri: item.media_url }} className="w-16 h-16 rounded-xl bg-gray-100" />
          ) : (
            <View className="w-16 h-16 rounded-xl bg-gray-100 items-center justify-center">
              <Ionicons name="newspaper-outline" size={28} color="#9CA3AF" />
            </View>
          )}
          <View className="flex-1 ml-4">
            <Text className="font-bold text-gray-900" numberOfLines={1}>{item.title_en || 'Text Post'}</Text>
            <Text className="text-gray-500 text-xs">by @{item.author_name}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDeletePost(item.id)} className="p-3">
            <Ionicons name="trash-outline" size={24} color="#EF4444" />
          </TouchableOpacity>
        </View>
      )}
    />
  );

  const handleDismissReport = async (id: string) => {
    try {
      await updateDoc(doc(db, 'reports', id), { status: 'dismissed' });
      fetchData();
    } catch {
      Alert.alert('Error', 'Failed to dismiss report');
    }
  };

  const handleDeleteReportedItem = (item: any) => {
    Alert.alert('Delete Reported Item', 'Remove the reported content and resolve this report?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const targetCol = item.targetCollection || (item.targetType === 'business' ? 'businesses' : item.targetType === 'professional' ? 'professionals' : 'posts');
            if (item.targetId && targetCol) {
              await deleteDoc(doc(db, targetCol, item.targetId)).catch(() => {});
            }
            await updateDoc(doc(db, 'reports', item.id), { status: 'resolved' });
            fetchData();
          } catch {
            Alert.alert('Error', 'Failed to resolve report');
          }
        },
      },
    ]);
  };

  const renderReports = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-4 rounded-3xl mb-4 shadow-sm border border-gray-100">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="font-bold text-lg flex-1 mr-2 text-red-600" numberOfLines={1}>
              {item.targetTitle || item.targetName || item.title_en || 'Reported Item'}
            </Text>
            <View className="bg-red-100 px-3 py-1 rounded-full">
              <Text className="text-red-700 text-[10px] font-bold uppercase">{item.reason || item.status || 'Report'}</Text>
            </View>
          </View>
          <Text className="text-gray-900 text-sm mb-1 font-bold" numberOfLines={1}>{item.reportType || item.itemType || item.targetType || 'Listing'}</Text>
          <Text className="text-gray-500 text-xs mb-4" numberOfLines={2}>{item.details || item.content_en || 'No additional details'}</Text>
          <View className="flex-row gap-3">
            <TouchableOpacity onPress={() => handleDeleteReportedItem(item)} className="flex-1 bg-red-500 py-3 rounded-2xl items-center">
              <Text className="text-white font-bold">Delete Target</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDismissReport(item.id)} className="flex-1 bg-gray-100 py-3 rounded-2xl items-center border border-gray-200">
              <Text className="text-gray-800 font-bold">Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={<Text className="text-center mt-20 text-gray-400">No open reports</Text>}
    />
  );

  const handleBanUser = async (id: string, currentlyBanned: boolean) => {
    Alert.alert(
      currentlyBanned ? 'Unban User' : 'Ban User',
      currentlyBanned ? 'Allow this user to access the app?' : 'Prevent this user from accessing the app?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: currentlyBanned ? 'Unban' : 'Ban', style: 'destructive', onPress: async () => {
          try {
            await banUser(id, !currentlyBanned);
            fetchData();
          } catch {
            Alert.alert('Error', 'Failed to update user status');
          }
        }}
      ]
    );
  };

  const handleRoleChange = async (id: string, currentRole: string) => {
    if (currentUserRole !== 'super_admin') {
      Alert.alert('Access Denied', 'Only Super Admins can change roles.');
      return;
    }
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    Alert.alert(
      'Change Role',
      `Change user role to ${nextRole.toUpperCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: async () => {
          try {
            await changeUserRole(id, nextRole as any);
            fetchData();
          } catch {
            Alert.alert('Error', 'Failed to change role');
          }
        }}
      ]
    );
  };

  const handleGrantRole = (user: any) => {
    setRoleModalUser(user);
  };

  const applyRoleGrant = async (newRole: 'user' | 'business' | 'professional' | 'admin', note: string) => {
    if (!roleModalUser) return;
    try {
      await grantRoleWithAudit(
        roleModalUser.id,
        newRole,
        auth.currentUser?.uid || 'admin',
        auth.currentUser?.email || '',
        note
      );
      setRoleModalUser(null);
      Alert.alert('Success', `Role updated to ${newRole}`);
      fetchData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to update role');
    }
  };

  const [showAddNewsModal, setShowAddNewsModal] = useState(false);
  const [newsTitleEn, setNewsTitleEn] = useState('');
  const [newsTitleTe, setNewsTitleTe] = useState('');
  const [newsContentEn, setNewsContentEn] = useState('');
  const [newsCategory, setNewsCategory] = useState('Development');
  const [newsSource, setNewsSource] = useState('Public Administration');
  const [submittingNews, setSubmittingNews] = useState(false);

  const handleCreateNews = async () => {
    if (!newsTitleEn.trim() || !newsContentEn.trim()) {
      Alert.alert('Missing Info', 'Please enter Title and Content');
      return;
    }
    setSubmittingNews(true);
    try {
      await createNews({
        title_en: newsTitleEn.trim(),
        title_te: newsTitleTe.trim() || undefined,
        content_en: newsContentEn.trim(),
        content_te: undefined,
        category: newsCategory,
        source: newsSource,
        status: 'published',
        publishedAt: new Date().toISOString().split('T')[0],
      });
      setShowAddNewsModal(false);
      setNewsTitleEn('');
      setNewsTitleTe('');
      setNewsContentEn('');
      Alert.alert('Success', 'City News Published!');
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create news');
    } finally {
      setSubmittingNews(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    Alert.alert('Delete Article', 'Are you sure you want to remove this news article?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNews(id);
            fetchData();
          } catch {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const renderUsers = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-4 rounded-3xl mb-4 shadow-sm border border-gray-100 flex-row items-center">
          <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center overflow-hidden border border-gray-200">
            {item.photoURL ? (
              <Image source={{ uri: item.photoURL }} className="w-full h-full" />
            ) : (
              <Ionicons name="person" size={24} color="#9CA3AF" />
            )}
          </View>
          <View className="flex-1 ml-4">
            <Text className="font-bold text-gray-900" numberOfLines={1}>{item.name || 'Anonymous'}</Text>
            <Text className="text-gray-500 text-xs">{item.email || item.phoneNumber || 'No contact info'}</Text>
            <TouchableOpacity onPress={() => handleGrantRole(item)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                <Text className={`text-[10px] uppercase font-bold ${item.role === 'admin' ? 'text-purple-600' : item.role === 'super_admin' ? 'text-red-600' : item.role === 'business' ? 'text-blue-600' : item.role === 'professional' ? 'text-green-600' : 'text-gray-500'}`}>
                  Role: {item.role || 'user'}
                </Text>
                <Text style={{ fontSize: 10, color: '#2563EB', fontWeight: '800' }}>[Grant / Change ⚙️]</Text>
              </View>
            </TouchableOpacity>
          </View>
          <TouchableOpacity 
            onPress={() => handleBanUser(item.id, item.isBanned)} 
            className={`px-4 py-2 rounded-xl border ${item.isBanned ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}
          >
            <Text className={`font-bold text-xs ${item.isBanned ? 'text-green-600' : 'text-red-600'}`}>
              {item.isBanned ? 'Unban' : 'Ban'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
      ListEmptyComponent={<Text className="text-center mt-20 text-gray-400">No users found</Text>}
    />
  );

  const renderNews = () => (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: '#111827' }}>City News Articles</Text>
        <TouchableOpacity
          onPress={() => setShowAddNewsModal(true)}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, gap: 4 }}
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>+ Add News</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#111827' }}>{item.title_en}</Text>
                {item.title_te ? (
                  <Text style={{ fontSize: 12, color: '#4B5563', marginTop: 2 }}>{item.title_te}</Text>
                ) : null}
              </View>
              <TouchableOpacity onPress={() => handleDeleteNews(item.id)} style={{ padding: 4 }}>
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 6 }} numberOfLines={2}>{item.content_en || item.summary_en || ''}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 10, color: '#2563EB', fontWeight: '700' }}>🏷️ {item.category || 'General'}</Text>
                <View style={{ backgroundColor: item.status === 'pending_approval' ? '#FEF3C7' : '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ fontSize: 9, fontWeight: '800', color: item.status === 'pending_approval' ? '#B45309' : '#15803D' }}>
                    {item.status === 'pending_approval' ? 'PENDING' : 'PUBLISHED'}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 10, color: '#9CA3AF' }}>📅 {item.publishedAt}</Text>
            </View>
            {item.status === 'pending_approval' && (
              <TouchableOpacity
                onPress={async () => {
                  try {
                    await updateDoc(doc(db, 'news', item.id), { status: 'published' });
                    Alert.alert('Approved', 'City Update is now published live!');
                    fetchData();
                  } catch (e: any) {
                    Alert.alert('Error', e?.message || 'Failed to approve update');
                  }
                }}
                style={{ marginTop: 10, backgroundColor: '#16A34A', paddingVertical: 8, borderRadius: 10, alignItems: 'center' }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>Approve & Publish</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40, color: '#9CA3AF' }}>No news articles found</Text>}
      />
    </View>
  );

  const renderGrants = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      renderItem={({ item }) => (
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#111827' }}>User: {item.targetUserId?.substring(0, 10)}...</Text>
            <View style={{ backgroundColor: item.role === 'business' ? '#DBEAFE' : item.role === 'professional' ? '#DCFCE7' : '#F3F4F6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: item.role === 'business' ? '#1D4ED8' : item.role === 'professional' ? '#15803D' : '#374151' }}>
                {item.role?.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>Granted by: {item.grantedByEmail || item.grantedByUid}</Text>
          <Text style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>Notes: {item.notes}</Text>
        </View>
      )}
      ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40, color: '#9CA3AF' }}>No access grant audit logs found</Text>}
    />
  );

  const renderBusinesses = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-5 rounded-3xl mb-4 shadow-sm border border-gray-100">
          <View className="flex-row items-center mb-3">
            {item.images && item.images.length > 0 ? (
              <Image source={{ uri: item.images[0] }} className="w-14 h-14 rounded-2xl mr-3 bg-gray-100" />
            ) : (
              <View className="w-14 h-14 rounded-2xl mr-3 bg-blue-50 items-center justify-center">
                <Ionicons name="storefront-outline" size={26} color="#2563EB" />
              </View>
            )}
            <View className="flex-1">
              <Text className="font-bold text-lg text-gray-900" numberOfLines={1}>{item.name_en || item.name_te}</Text>
              <Text className="text-gray-500 text-xs mt-0.5">📞 {item.phone}</Text>
              {(item.ownerEmail || item.email) ? (
                <Text className="text-blue-600 text-[11px] mt-0.5" numberOfLines={1}>✉️ {item.ownerEmail || item.email}</Text>
              ) : null}
              <View className="flex-row items-center gap-1.5 mt-1.5">
                <View className={`px-2 py-0.5 rounded-md ${item.planId === 'premium' || item.planId === 'biz_premium' || item.planId === 'pro_premium' || item.planId === 'yearly' ? 'bg-amber-100' : item.planId === 'verified' || item.planId === 'biz_standard' || item.planId === 'pro_standard' || item.paymentStatus === 'paid' ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                  <Text className={`text-[9px] font-black uppercase ${item.planId === 'premium' || item.planId === 'biz_premium' || item.planId === 'pro_premium' || item.planId === 'yearly' ? 'text-amber-800' : item.planId === 'verified' || item.planId === 'biz_standard' || item.planId === 'pro_standard' || item.paymentStatus === 'paid' ? 'text-emerald-800' : 'text-gray-600'}`}>
                    {item.planId === 'premium' || item.planId === 'biz_premium' || item.planId === 'yearly'
                      ? '👑 Premium (₹999/yr)'
                      : item.planId === 'pro_premium'
                      ? '👑 Elite Pro (₹499/yr)'
                      : item.planId === 'pro_standard'
                      ? '🛡️ Verified Pro (₹199/6mo)'
                      : item.planId === 'verified' || item.planId === 'biz_standard' || item.paymentStatus === 'paid'
                      ? '🛡️ Standard (₹399/6mo)'
                      : 'Basic Free'}
                  </Text>
                </View>
                <View className={`px-2 py-0.5 rounded-md ${item.paymentStatus === 'paid' ? 'bg-green-100' : 'bg-gray-100'}`}>
                  <Text className={`text-[9px] font-black uppercase ${item.paymentStatus === 'paid' ? 'text-green-800' : 'text-gray-500'}`}>
                    {item.paymentStatus === 'paid' ? '💳 PAID' : 'FREE / UNPAID'}
                  </Text>
                </View>
              </View>
            </View>
            <View className="bg-amber-100 px-3 py-1 rounded-full">
              <Text className="text-amber-700 text-[10px] font-bold uppercase">Pending</Text>
            </View>
          </View>

          <Text className="text-gray-600 text-xs mb-3">📍 {item.address}</Text>

          {/* Website and Map Verification Links */}
          <View className="flex-row flex-wrap gap-2 mb-4">
            {item.website ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(item.website).catch(() => Alert.alert('Error', 'Cannot open website URL'))}
                className="flex-row items-center bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl"
              >
                <Ionicons name="globe-outline" size={14} color="#7C3AED" />
                <Text className="text-purple-700 text-xs font-bold ml-1.5" numberOfLines={1}>
                  Open Website ↗
                </Text>
              </TouchableOpacity>
            ) : (
              <View className="flex-row items-center bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-xl">
                <Text className="text-gray-400 text-xs">No Website</Text>
              </View>
            )}

            {item.googleMapsUrl ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(item.googleMapsUrl).catch(() => Alert.alert('Error', 'Cannot open Google Maps URL'))}
                className="flex-row items-center bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl"
              >
                <Ionicons name="map-outline" size={14} color="#0284C7" />
                <Text className="text-sky-700 text-xs font-bold ml-1.5">
                  View on Map ↗
                </Text>
              </TouchableOpacity>
            ) : item.address ? (
              <TouchableOpacity
                onPress={() => {
                  const q = encodeURIComponent(`${item.name_en || ''}, ${item.address}, Kurnool`);
                  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`).catch(() => {});
                }}
                className="flex-row items-center bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-xl"
              >
                <Ionicons name="navigate-outline" size={14} color="#6B7280" />
                <Text className="text-gray-600 text-xs font-bold ml-1.5">
                  Search Location ↗
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-3">
            <TouchableOpacity onPress={() => handleBusinessAction(item.id, 'approve')} className="flex-1 bg-green-500 py-3 rounded-2xl items-center shadow-sm">
              <Text className="text-white font-bold text-sm">Approve & Verify</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleBusinessAction(item.id, 'reject')} className="flex-1 bg-red-50 py-3 rounded-2xl items-center border border-red-100">
              <Text className="text-red-500 font-bold text-sm">Reject</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={<Text className="text-center mt-20 text-gray-400">No pending business registrations</Text>}
    />
  );

  const handleToggleMarketStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
      await updateDoc(doc(db, 'marketplace', id), { status: newStatus });
      Alert.alert('Success', `Listing set to ${newStatus}`);
      fetchData();
    } catch {
      Alert.alert('Error', 'Failed to update marketplace item status');
    }
  };

  const handleDeleteMarketItem = async (id: string) => {
    Alert.alert('Delete Listing', 'Remove this marketplace listing?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'marketplace', id));
            Alert.alert('Deleted', 'Marketplace listing removed');
            fetchData();
          } catch {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const renderMarketplace = () => (
    <FlatList
      data={data}
      keyExtractor={(item) => item.id.toString()}
      className="p-4"
      renderItem={({ item }) => (
        <View className="bg-white p-4 rounded-3xl mb-4 shadow-sm border border-gray-100">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="font-bold text-base text-gray-900 flex-1 mr-2" numberOfLines={1}>
              {item.title_en}
            </Text>
            <View className="bg-blue-100 px-2 py-0.5 rounded-md">
              <Text className="text-blue-700 font-black text-xs">{item.price}</Text>
            </View>
          </View>
          <Text className="text-gray-500 text-xs mb-1">🏷️ {item.category} • {item.condition}</Text>
          <Text className="text-gray-600 text-xs mb-1">📍 {item.area} | Seller: {item.sellerName} (📞 {item.sellerPhone})</Text>
          <View className="flex-row gap-2 mt-3">
            <TouchableOpacity
              onPress={() => handleToggleMarketStatus(item.id, item.status || 'active')}
              className={`flex-1 py-2.5 rounded-xl items-center ${item.status === 'active' ? 'bg-amber-500' : 'bg-green-600'}`}
            >
              <Text className="text-white font-bold text-xs">
                {item.status === 'active' ? 'Suspend' : 'Activate'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteMarketItem(item.id)}
              className="flex-1 py-2.5 bg-red-50 border border-red-100 rounded-xl items-center"
            >
              <Text className="text-red-600 font-bold text-xs">Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={<Text className="text-center mt-20 text-gray-400">No marketplace listings</Text>}
    />
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 py-6 border-b border-gray-100 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-black text-gray-900">Admin Panel</Text>
          <Text className="text-[10px] text-blue-600 font-bold uppercase tracking-widest">Command Center</Text>
        </View>
        <TouchableOpacity
          onPress={handleLogout}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}
        >
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 13, marginLeft: 6 }}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row px-4 py-4 space-x-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(['overview', 'businesses', 'promotions', 'posts', 'reports', 'users', 'news', 'marketplace', 'grants'] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setActiveTab(t)}
              className={`px-4 py-2 rounded-full border mr-2 ${activeTab === t ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-100'}`}
            >
              <Text className={`font-bold text-xs uppercase ${activeTab === t ? 'text-white' : 'text-gray-400'}`}>{t.replace('_', ' ')}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <View className="flex-1">
          {activeTab === 'overview'     && renderOverview()}
          {activeTab === 'businesses'   && renderBusinesses()}
          {activeTab === 'promotions'   && renderPromotions()}
          {activeTab === 'posts'        && renderModeration()}
          {activeTab === 'reports'      && renderReports()}
          {activeTab === 'users'        && renderUsers()}
          {activeTab === 'news'         && renderNews()}
          {activeTab === 'marketplace'  && renderMarketplace()}
          {activeTab === 'grants'       && renderGrants()}
        </View>
      )}

      {/* Modal for adding City News */}
      <Modal visible={showAddNewsModal} animationType="slide" transparent statusBarTranslucent onRequestClose={() => setShowAddNewsModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: '#111827' }}>Add City News</Text>
              <TouchableOpacity onPress={() => setShowAddNewsModal(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>Title (English) *</Text>
              <TextInput
                value={newsTitleEn}
                onChangeText={setNewsTitleEn}
                placeholder="e.g. New Flyover opened at Bellary Chowrasta"
                style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 13, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>Title (Telugu)</Text>
              <TextInput
                value={newsTitleTe}
                onChangeText={setNewsTitleTe}
                placeholder="e.g. బళ్లారి చౌరస్తా వద్ద నూతన ఫ్లైఓవర్ ప్రారంభం"
                style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 13, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>Category</Text>
              <TextInput
                value={newsCategory}
                onChangeText={setNewsCategory}
                placeholder="Development / Tourism / Culture"
                style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 13, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>Source Attribution</Text>
              <TextInput
                value={newsSource}
                onChangeText={setNewsSource}
                placeholder="e.g. Kurnool District Administration / Public Release"
                style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 13, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 }}>Content (English) *</Text>
              <TextInput
                value={newsContentEn}
                onChangeText={setNewsContentEn}
                placeholder="Enter full news report..."
                multiline
                numberOfLines={4}
                style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 13, marginBottom: 20, textAlignVertical: 'top' }}
              />

              <TouchableOpacity
                onPress={handleCreateNews}
                disabled={submittingNews}
                style={{ backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginBottom: 20 }}
              >
                {submittingNews ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>Publish City News</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Role Grant Modal (avoids Android 3-button Alert.alert truncation) */}
      <Modal
        visible={Boolean(roleModalUser)}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleModalUser(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 4 }}>
              Role Access: {roleModalUser?.name || 'User'}
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 16 }}>
              Current Role: {roleModalUser?.role || 'user'}
            </Text>
            <TouchableOpacity
              onPress={() => applyRoleGrant('user', 'Reset to Citizen')}
              style={{ backgroundColor: '#F3F4F6', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginBottom: 8 }}
            >
              <Text style={{ fontWeight: '700', color: '#1F2937' }}>Citizen (Reset to User)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => applyRoleGrant('business', 'Admin granted Business Merchant access')}
              style={{ backgroundColor: '#DBEAFE', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginBottom: 8 }}
            >
              <Text style={{ fontWeight: '700', color: '#1D4ED8' }}>Business Merchant</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => applyRoleGrant('professional', 'Admin granted Professional access')}
              style={{ backgroundColor: '#D1FAE5', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginBottom: 8 }}
            >
              <Text style={{ fontWeight: '700', color: '#047857' }}>Service Professional</Text>
            </TouchableOpacity>
            {currentUserRole === 'super_admin' && (
              <TouchableOpacity
                onPress={() => applyRoleGrant('admin', 'Super Admin elevated user to Admin')}
                style={{ backgroundColor: '#FEF3C7', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginBottom: 8 }}
              >
                <Text style={{ fontWeight: '700', color: '#B45309' }}>Admin Role</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setRoleModalUser(null)}
              style={{ paddingVertical: 10, alignItems: 'center', marginTop: 4 }}
            >
              <Text style={{ fontWeight: '700', color: '#6B7280' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
