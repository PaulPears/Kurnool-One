import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../config/firebase';
import { useLanguage } from '../context/LanguageContext';
import {
  getNotifications,
  getBroadcastNotifications,
  markNotificationsRead,
} from '../services/firestoreService';

function toDateObj(raw: any): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw?.toDate === 'function') {
    const d = raw.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (typeof raw?.seconds === 'number') {
    const d = new Date(raw.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateLabel(raw: any): string {
  const d = toDateObj(raw);
  if (!d) return '';
  try {
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function NotificationScreen({ navigation }: any) {
  const { language } = useLanguage();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      let uid = auth.currentUser?.uid || '';
      if (!uid) {
        const stored = await AsyncStorage.getItem('user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            uid = parsed?.uid || parsed?.id || '';
          } catch {}
        }
      }

      let personalData: any[] = [];
      if (uid) {
        personalData = await getNotifications(uid);
        await markNotificationsRead(uid).catch(() => {});
      }

      const broadcasts = await getBroadcastNotifications(20);

      const combined = [...broadcasts, ...personalData].sort((a, b) => {
        const timeA = toDateObj(a.created_at || a.createdAt)?.getTime() || 0;
        const timeB = toDateObj(b.created_at || b.createdAt)?.getTime() || 0;
        return timeB - timeA;
      });

      setNotifications(combined);
    } catch (error) {
      console.error('NotificationScreen load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(false);
  }, [fetchNotifications]);

  const handleNotificationPress = (item: any) => {
    const actionUrl = String(item.actionUrl || '').toLowerCase();
    const category = String(item.category || '').toLowerCase();
    const type = String(item.type || '').toLowerCase();

    if (item.isBroadcast) {
      if (actionUrl.includes('offer') || actionUrl.includes('classified') || category === 'deal' || category === 'offer') {
        navigation.navigate('Main', { screen: 'Offers' });
      } else if (actionUrl.includes('rent') || category === 'rent') {
        navigation.navigate('HouseRent');
      } else if (actionUrl.includes('news') || category === 'breaking' || category === 'news' || category === 'updates') {
        navigation.navigate('News');
      } else if (actionUrl.includes('directory') || category === 'directory' || category === 'business') {
        navigation.navigate('Main', { screen: 'Directory' });
      } else if (actionUrl.includes('explore') || category === 'event' || category === 'tourism') {
        navigation.navigate('Main', { screen: 'Explore' });
      } else {
        navigation.navigate('Main', { screen: 'Home' });
      }
      return;
    }

    if (type === 'deal' || type === 'offer') {
      navigation.navigate('Main', { screen: 'Offers' });
    } else if (type === 'news') {
      navigation.navigate('News');
    } else if (type === 'rent') {
      navigation.navigate('HouseRent');
    } else if (type === 'business' && (item.businessId || item.targetId)) {
      navigation.navigate('BusinessDetail', { businessId: item.businessId || item.targetId });
    } else if ((type === 'pro' || type === 'professional') && (item.proId || item.targetId)) {
      navigation.navigate('ProfessionalDetail', { proId: item.proId || item.targetId });
    } else if (type === 'lead' || item.actionType) {
      if (item.targetType === 'professional') {
        navigation.navigate('ManageProfessional');
      } else {
        navigation.navigate('ManageBusiness');
      }
    } else {
      navigation.navigate('Main', { screen: 'Home' });
    }
  };

  const renderNotification = ({ item }: any) => {
    const dateLabel = formatDateLabel(item.created_at || item.createdAt);

    if (item.isBroadcast) {
      return (
        <TouchableOpacity
          onPress={() => handleNotificationPress(item)}
          activeOpacity={0.8}
          className="px-4 py-4 border-b border-gray-100 flex-row items-start bg-amber-50/40"
        >
          <View className="w-11 h-11 rounded-2xl bg-amber-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="megaphone" size={20} color="#D97706" />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5 mb-1">
              <Text className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                {item.category === 'deal'
                  ? '🏷️ Offer'
                  : item.category === 'breaking'
                    ? '⚡ City Update'
                    : item.category === 'alert'
                      ? '⚠️ Alert'
                      : '📢 Announcement'}
              </Text>
              {dateLabel ? <Text className="text-gray-400 text-xs">{dateLabel}</Text> : null}
            </View>
            <Text className="font-bold text-gray-900 text-sm leading-snug">{item.title || 'Kurnool One Update'}</Text>
            {item.body ? (
              <Text className="text-gray-600 text-xs mt-1 leading-relaxed">{item.body}</Text>
            ) : null}
          </View>
        </TouchableOpacity>
      );
    }

    const isRead = Boolean(item.isRead || item.read);
    const iconName =
      item.actionType === 'call'
        ? 'call'
        : item.actionType === 'whatsapp'
          ? 'logo-whatsapp'
          : 'notifications';
    const iconColor = item.actionType === 'whatsapp' ? '#16A34A' : '#2563EB';

    return (
      <TouchableOpacity
        onPress={() => handleNotificationPress(item)}
        activeOpacity={0.8}
        className={`px-4 py-4 border-b border-gray-100 flex-row items-start ${isRead ? 'bg-white' : 'bg-blue-50/50'}`}
      >
        <View className="w-11 h-11 rounded-2xl bg-blue-100 items-center justify-center mr-3 mt-0.5">
          <Ionicons name={iconName as any} size={20} color={iconColor} />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-gray-900 text-sm leading-snug">
            {item.title || (language === 'en' ? 'Kurnool One Alert' : 'కర్నూలు వన్ నోటిఫికేషన్')}
          </Text>
          {item.body ? (
            <Text className="text-gray-600 text-xs mt-1 leading-relaxed">{item.body}</Text>
          ) : null}
          {dateLabel ? <Text className="text-gray-400 text-xs mt-1">{dateLabel}</Text> : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-4 py-4 border-b border-gray-100 flex-row items-center justify-center relative">
        <Text className="text-xl font-bold text-gray-900">
          {language === 'en' ? 'Notifications' : 'నోటిఫికేషన్లు'}
        </Text>
        <TouchableOpacity
          onPress={() =>
            navigation.canGoBack()
              ? navigation.goBack()
              : navigation.navigate('Main', { screen: 'Home' })
          }
          className="absolute right-4 top-4"
        >
          <Ionicons name="close" size={28} color="#1F2937" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" className="mt-10" />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item, idx) => String(item.id || idx)}
          renderItem={renderNotification}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchNotifications(true)}
              colors={['#2563EB']}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center mt-20 px-8">
              <Ionicons name="notifications-off-outline" size={52} color="#CBD5E1" />
              <Text className="text-lg font-bold text-gray-800 mt-4">
                {language === 'en' ? 'No notifications yet' : 'ఇంకా నోటిఫికేషన్లు లేవు'}
              </Text>
              <Text className="text-gray-500 text-xs text-center mt-1.5 leading-relaxed">
                {language === 'en'
                  ? 'Kurnool city updates, local business offers, and Call/WhatsApp inquiry alerts will appear here.'
                  : 'కర్నూలు నగర విశేషాలు, స్థానిక ఆఫర్లు మరియు కస్టమర్ విచారణ అలర్ట్‌లు ఇక్కడ కనిపిస్తాయి.'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
