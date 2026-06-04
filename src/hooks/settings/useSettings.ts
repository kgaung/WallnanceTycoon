import { useCallback } from 'react';
import { create } from 'zustand';
import { STORAGE_KEYS, saveGameData, loadGameData } from '@/utils/saveGame';

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  notificationsEnabled: boolean;
  competitorAI: 'Low' | 'Medium' | 'High';
  autoSave: boolean;
  hapticFeedback: boolean;
  darkMode: boolean;
  language: 'en' | 'es' | 'fr';
}

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  notificationsEnabled: true,
  competitorAI: 'Medium',
  autoSave: true,
  hapticFeedback: true,
  darkMode: false,
  language: 'en',
};

interface SettingsStore {
  settings: GameSettings;
  isLoaded: boolean;
  setSettings: (s: GameSettings) => void;
  setLoaded: (v: boolean) => void;
}

// ✅ Zustand store — single source of truth for settings in memory
const useSettingsStore = create<SettingsStore>((set) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  setSettings: (settings) => set({ settings }),
  setLoaded: (isLoaded) => set({ isLoaded }),
}));

export function useSettings() {
  const { settings, isLoaded, setSettings, setLoaded } = useSettingsStore();

  // ✅ Call once in app/_layout.tsx useEffect
  const initSettings = useCallback(async () => {
    if (isLoaded) return;
    const saved = await loadGameData<GameSettings>(
      STORAGE_KEYS.SETTINGS,
      DEFAULT_SETTINGS
    );
    // ✅ Merge so new keys added in future are always present
    setSettings({ ...DEFAULT_SETTINGS, ...saved });
    setLoaded(true);
  }, [isLoaded]);

  // ✅ Update single key — fixes broken update issue
  const updateSetting = useCallback(
    async <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings); // instant in-memory update (no flicker)
      await saveGameData(STORAGE_KEYS.SETTINGS, newSettings); // persist
    },
    [settings]
  );

  // ✅ Update multiple keys at once
  const updateSettings = useCallback(
    async (partial: Partial<GameSettings>) => {
      const newSettings = { ...settings, ...partial };
      setSettings(newSettings);
      await saveGameData(STORAGE_KEYS.SETTINGS, newSettings);
    },
    [settings]
  );

  const resetSettings = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    await saveGameData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    isLoading: !isLoaded,
    initSettings,
    updateSetting,
    updateSettings,
    resetSettings,
  };
}