import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { doc, setDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../config/firebase';

const INSTALL_ID_KEY = '@kurnool_one_install_id';
const INSTALL_SYNCED_KEY = '@kurnool_one_install_synced_v1';
const LAST_ACTIVE_SYNC_KEY = '@kurnool_one_last_active_sync_ms';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function generateInstallId(): string {
  const rand = Math.random().toString(36).slice(2, 12);
  const rand2 = Math.random().toString(36).slice(2, 10);
  return `inst_${Platform.OS}_${Date.now().toString(36)}_${rand}${rand2}`;
}

/**
 * Records 1 lightweight document in `app_installs/{installId}` per device installation.
 * Runs at most once per install (plus optional UID link on first login) to keep Firestore writes near zero.
 */
export async function trackAppInstallOnce(uid?: string): Promise<void> {
  try {
    if (Platform.OS === 'web') return;
    let installId = await AsyncStorage.getItem(INSTALL_ID_KEY);
    if (!installId) {
      installId = generateInstallId();
      await AsyncStorage.setItem(INSTALL_ID_KEY, installId);
    }

    const syncedState = await AsyncStorage.getItem(INSTALL_SYNCED_KEY);
    const desiredState = uid ? `linked_${uid}` : 'anon';
    if (syncedState === desiredState || (syncedState?.startsWith('linked_') && !uid)) {
      return;
    }

    const nowIso = new Date().toISOString();
    const appVersion = Application.nativeApplicationVersion || '1.0.11';
    const payload: Record<string, any> = {
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      appVersion,
      lastSeenAt: nowIso,
    };
    if (!syncedState) {
      payload.firstSeenAt = nowIso;
    }
    if (uid) {
      payload.uid = uid;
    }

    await setDoc(doc(db, 'app_installs', installId), payload, { merge: true });
    await AsyncStorage.setItem(INSTALL_SYNCED_KEY, desiredState);
  } catch {
    // Non-blocking telemetry
  }
}

/**
 * Throttled 1-write-per-24h activity stamp on `users/{uid}` for accurate DAU/WAU/MAU
 * and Android vs Web user breakdown in Admin Panel.
 */
export async function trackDailyActiveUser(uid: string): Promise<void> {
  try {
    if (!uid || Platform.OS === 'web') return;
    const lastSyncStr = await AsyncStorage.getItem(`${LAST_ACTIVE_SYNC_KEY}_${uid}`);
    const lastSync = lastSyncStr ? Number(lastSyncStr) : 0;
    const now = Date.now();
    if (lastSync && now - lastSync < ONE_DAY_MS) {
      return;
    }

    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    await setDoc(
      doc(db, 'users', uid),
      {
        lastActiveAt: new Date(now).toISOString(),
        lastPlatform: platform,
        platforms: arrayUnion(platform),
      },
      { merge: true }
    );
    await AsyncStorage.setItem(`${LAST_ACTIVE_SYNC_KEY}_${uid}`, String(now));
  } catch {
    // Non-blocking telemetry
  }
}
