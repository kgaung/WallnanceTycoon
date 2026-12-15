import AsyncStorage from '@react-native-async-storage/async-storage';
import { DevSettings } from 'react-native';
import { ACTIVE_PLAYER_PROFILE_KEY, getPlayerProfiles, type PlayerProfile } from './playerProfiles';

const SCOPED_KEYS = new Set([
  '@wallnance_balance', '@wallnance_portfolio', '@wallnance_last_update', '@wallnance_player_stats',
  '@wallnance_transactions', '@wallnance_wlc_balance', '@wallnance_applied_currency_rewards',
  '@wallnance_learning', '@wallnance_quests', '@wallnance_challenges', '@wallnance_streak',
  '@wallnance_lessons_completed', '@wallnance_achievements', '@wallnance_rewards_system',
  '@wallnance_settings', '@wallnance_last_visit', '@wallnance_events_count', '@wallnance_company_name',
  '@wallnance_player_avatar', '@wallnance_player_border', '@wallnance_shop_owned',
  'gameData', 'gameState', 'profileName',
]);
const SCOPED_PREFIXES = ['@wallnance_winter_festival_'];
const LEGACY_MIGRATED_PROFILE_KEY = '@wallnance_legacy_migrated_profile';

let activeProfileId = '';
let activeProfilePromise: Promise<void> | null = null;
const keyForProfile = (profileId: string, key: string) => `@wallnance_profile/${profileId}/${key}`;
const isScopedKey = (key: string) => SCOPED_KEYS.has(key) || SCOPED_PREFIXES.some((prefix) => key.startsWith(prefix));
const scopedKey = (key: string) => activeProfileId && isScopedKey(key) ? keyForProfile(activeProfileId, key) : key;

export async function activatePlayerProfile(profile: PlayerProfile, migrateLegacy = false): Promise<boolean> {
  const previousProfileId = activeProfileId;
  const activeOnDisk = await AsyncStorage.getItem(ACTIVE_PLAYER_PROFILE_KEY);
  const legacyProfileId = profile.id === `player-${encodeURIComponent(profile.name).toLowerCase()}`;
  const migrationTarget = await AsyncStorage.getItem(LEGACY_MIGRATED_PROFILE_KEY);
  const shouldMigrate = (migrateLegacy || (!activeOnDisk && legacyProfileId)) && !migrationTarget;

  if (shouldMigrate) {
    const legacyKeys = await AsyncStorage.getAllKeys();
    const copies: [string, string][] = [];
    for (const key of legacyKeys) {
      if (!isScopedKey(key)) continue;
      const target = keyForProfile(profile.id, key);
      if (await AsyncStorage.getItem(target) !== null) continue;
      const value = await AsyncStorage.getItem(key);
      if (value !== null) copies.push([target, value]);
    }
    if (copies.length) await AsyncStorage.multiSet(copies);
    await AsyncStorage.setItem(LEGACY_MIGRATED_PROFILE_KEY, profile.id);
  }

  activeProfileId = profile.id;
  await AsyncStorage.setItem(ACTIVE_PLAYER_PROFILE_KEY, profile.id);
  await AsyncStorage.setItem(keyForProfile(profile.id, '@wallnance_company_name'), profile.name);
  await AsyncStorage.setItem('@wallnance_company_name', profile.name);

  return previousProfileId !== profile.id;
}

export async function reloadPlayerApplication(): Promise<void> {
  if (typeof window !== 'undefined') {
    window.location.assign('/');
    return;
  }
  try {
    const updates = await import('expo-updates');
    await updates.reloadAsync();
  } catch (error) {
    if (__DEV__) {
      DevSettings.reload();
    } else {
      console.error('Could not restart the app after switching player profiles:', error);
    }
  }
}

export async function ensureActivePlayerProfile(): Promise<void> {
  if (activeProfileId) return;
  if (!activeProfilePromise) {
    activeProfilePromise = (async () => {
      const activeId = await AsyncStorage.getItem(ACTIVE_PLAYER_PROFILE_KEY);
      const profiles = await getPlayerProfiles();
      if (activeId) {
        const active = profiles.find((profile) => profile.id === activeId);
        if (active) {
          await activatePlayerProfile(active, active.createdAt === new Date(0).toISOString());
          return;
        }
      }
      const first = profiles[0];
      if (first) await activatePlayerProfile(first, true);
    })().finally(() => {
      activeProfilePromise = null;
    });
  }
  await activeProfilePromise;
}

const profileStorage = {
  getItem: async (key: string) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.getItem(scopedKey(key));
  },
  setItem: async (key: string, value: string) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.setItem(scopedKey(key), value);
  },
  removeItem: async (key: string) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.removeItem(scopedKey(key));
  },
  multiGet: async (keys: string[]) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.multiGet(keys.map(scopedKey));
  },
  multiSet: async (pairs: [string, string][]) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.multiSet(pairs.map(([key, value]) => [scopedKey(key), value]));
  },
  multiRemove: async (keys: string[]) => {
    await ensureActivePlayerProfile();
    return AsyncStorage.multiRemove(keys.map(scopedKey));
  },
  getAllKeys: async () => {
    await ensureActivePlayerProfile();
    const keys = await AsyncStorage.getAllKeys();
    const prefix = activeProfileId ? `@wallnance_profile/${activeProfileId}/` : '';
    return keys.flatMap((key) => key.startsWith(prefix) ? [key.slice(prefix.length)] : (!key.startsWith('@wallnance_profile/') ? [key] : []));
  },
};

export default profileStorage;
