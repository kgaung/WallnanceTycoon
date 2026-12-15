import { useCallback } from 'react';
import { create } from 'zustand';
import { STORAGE_KEYS, saveGameData, loadGameData } from '@/utils/saveGame';
import type { GameThemeId } from '@/src/constants/Colors';

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  notificationsEnabled: boolean;
  competitorAI: 'Low' | 'Medium' | 'High';
  autoSave: boolean;
  hapticFeedback: boolean;
  darkMode: boolean;
  gameTheme: GameThemeId;
  language: 'en' | 'es' | 'fr' | 'my';
}

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  notificationsEnabled: true,
  competitorAI: 'Medium',
  autoSave: true,
  hapticFeedback: true,
  darkMode: false,
  gameTheme: 'cozy',
  language: 'en',
};

interface SettingsStore {
  settings: GameSettings;
  isLoaded: boolean;
  setSettings: (s: GameSettings) => void;
  setLoaded: (v: boolean) => void;
}

const useSettingsStore = create<SettingsStore>((set) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  setSettings: (settings) => set({ settings }),
  setLoaded: (isLoaded) => set({ isLoaded }),
}));

let settingsInitialization: Promise<void> | null = null;
let settingsWriteQueue: Promise<void> = Promise.resolve();

function queueSettingsUpdate(
  update: (current: GameSettings) => GameSettings
): Promise<void> {
  const operation = settingsWriteQueue.then(async () => {
    const current = useSettingsStore.getState().settings;
    const next = update(current);
    await saveGameData(STORAGE_KEYS.SETTINGS, next);
    useSettingsStore.getState().setSettings(next);
  });

  settingsWriteQueue = operation.catch(() => undefined);
  return operation;
}

export function useSettings() {
  const { settings, isLoaded } = useSettingsStore();

  const initSettings = useCallback(async () => {
    if (useSettingsStore.getState().isLoaded) return;

    if (!settingsInitialization) {
      settingsInitialization = loadGameData<GameSettings>(
        STORAGE_KEYS.SETTINGS,
        DEFAULT_SETTINGS
      )
        .then((saved) => {
          useSettingsStore.getState().setSettings({
            ...DEFAULT_SETTINGS,
            ...saved,
          });
          useSettingsStore.getState().setLoaded(true);
        })
        .finally(() => {
          settingsInitialization = null;
        });
    }

    await settingsInitialization;
  }, []);

  const updateSetting = useCallback(
    async <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
      await queueSettingsUpdate((current) => ({ ...current, [key]: value }));
    },
    []
  );

  const updateSettings = useCallback(async (partial: Partial<GameSettings>) => {
    await queueSettingsUpdate((current) => ({ ...current, ...partial }));
  }, []);

  const resetSettings = useCallback(async () => {
    await queueSettingsUpdate(() => DEFAULT_SETTINGS);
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

export function useLanguage() {
  return useSettingsStore((state) => state.settings.language);
}
