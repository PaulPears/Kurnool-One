import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../config/firebase';

const { width } = Dimensions.get('window');

export default function SplashScreen({ navigation }: any) {
  const fadeAnim = useRef(new Animated.Value(0.4)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Snappy entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: false,
      }),
    ]).start();

    // 2. Wait briefly for Firebase Auth to restore session so deleted/revoked accounts cannot enter as ghost sessions
    let settled = false;
    const finishRouting = async (firebaseUser: any) => {
      if (settled) return;
      settled = true;
      try {
        if (firebaseUser && !firebaseUser.isAnonymous) {
          navigation.replace('Main');
          return;
        }
        // Clear any stale local user cache (including saved lead contact) if Firebase Auth has no active session
        await AsyncStorage.multiRemove(['user', 'token', 'auth_role', '@kurnool_lead_user']).catch(() => {});
        navigation.replace('MobileFirebaseLogin');
      } catch {
        navigation.replace('MobileFirebaseLogin');
      }
    };

    let authDelayTimer: ReturnType<typeof setTimeout> | null = null;
    const unsubAuth = auth.onAuthStateChanged((fbUser) => {
      if (fbUser && !fbUser.isAnonymous) {
        if (authDelayTimer) clearTimeout(authDelayTimer);
        authDelayTimer = setTimeout(() => finishRouting(fbUser), 900);
      }
    });

    const timer = setTimeout(() => {
      finishRouting(auth.currentUser);
    }, 1500);

    return () => {
      unsubAuth();
      clearTimeout(timer);
      if (authDelayTimer) clearTimeout(authDelayTimer);
    };
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width * 0.5],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Main Branding Center */}
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.appName}>Kurnool One</Text>
        <Text style={styles.appNameTe}>కర్నూలు వన్</Text>
        
        <View style={styles.badgeContainer}>
          <Text style={styles.tagline}>
            Everything in One App • అన్నీ ఒకే యాప్‌లో
          </Text>
        </View>
      </Animated.View>

      {/* Loading Progress Bar at Bottom */}
      <View style={styles.footer}>
        <View style={styles.progressBarBackground}>
          <Animated.View
            style={[styles.progressBarFill, { width: progressWidth }]}
          />
        </View>
        <Text style={styles.footerNote}>Connecting Kurnool...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 110,
    height: 110,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    marginBottom: 20,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  appName: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  appNameTe: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 4,
    marginBottom: 12,
  },
  badgeContainer: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  tagline: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  footer: {
    position: 'absolute',
    bottom: 50,
    alignItems: 'center',
  },
  progressBarBackground: {
    width: width * 0.5,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 2,
  },
  footerNote: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
