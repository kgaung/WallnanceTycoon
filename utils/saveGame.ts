import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ All storage keys in one place — single source of truth
export const STORAGE_KEYS = {
  BALANCE:      '@wallnance_balance',
  PORTFOLIO:    '@wallnance_portfolio',
  LAST_UPDATE:  '@wallnance_last_update',
  PLAYER_STATS: '@wallnance_player_stats',
  TRANSACTIONS: '@wallnance_transactions',
  SETTINGS:     '@wallnance_settings',
  LAST_VISIT:   '@wallnance_last_visit',
  EVENTS_COUNT: '@wallnance_events_count',
};

// ✅ Generic save
export const saveGameData = async (key: string, data: any): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error(`❌ Failed to save [${key}]:`, err);
    throw err;
  }
};

// ✅ Generic load with typed fallback
export const loadGameData = async <T>(key: string, fallback: T): Promise<T> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`❌ Failed to load [${key}]:`, err);
    return fallback;
  }
};

// ✅ Clear all game data (reset / logout)
export const clearAllGameData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
  } catch (err) {
    console.error('❌ Failed to clear game data:', err);
    throw err;
  }
};