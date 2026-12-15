import { useEffect } from 'react';
import AsyncStorage from '@/utils/playerStorage';
import { updatePlayerProfile } from '@/utils/playerProfiles';
import { create } from 'zustand';

const COMPANY_NAME_KEY = '@wallnance_company_name';
const PLAYER_NAMES_KEY = '@wallnance_player_names';
const GAME_DATA_KEY = 'gameData';

interface CompanyNameState {
  companyName: string | null;
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  setCompanyName: (name: string) => Promise<boolean>;
}

const useCompanyNameStore = create<CompanyNameState>((set) => ({
  companyName: null,
  isLoading: true,
  isLoaded: false,
  error: null,
  setCompanyName: async (name) => {
    const trimmedName = name.trim();
    if (trimmedName.length > 0 && trimmedName.length < 3) {
      set({ error: 'Company name must be at least 3 characters' });
      return false;
    }

    try {
      const previousName = useCompanyNameStore.getState().companyName;
      if (!trimmedName) {
        await AsyncStorage.removeItem(COMPANY_NAME_KEY);
        set({ companyName: null, error: null });
      } else {
        await AsyncStorage.setItem(COMPANY_NAME_KEY, trimmedName);
        set({ companyName: trimmedName, error: null });

        // Keep the startup player picker and saved game label in sync with Profile.
        try {
          const serializedGameData = await AsyncStorage.getItem(GAME_DATA_KEY);
          if (serializedGameData) {
            const gameData: unknown = JSON.parse(serializedGameData);
            if (typeof gameData === 'object' && gameData !== null && !Array.isArray(gameData)) {
              await AsyncStorage.setItem(
                GAME_DATA_KEY,
                JSON.stringify({ ...gameData, playerName: trimmedName })
              );
            }
          }

          const serializedNames = await AsyncStorage.getItem(PLAYER_NAMES_KEY);
          let previousNames: string[] = [];
          if (serializedNames) {
            const parsedNames: unknown = JSON.parse(serializedNames);
            if (Array.isArray(parsedNames)) {
              previousNames = parsedNames.filter((savedName): savedName is string => (
                typeof savedName === 'string' && savedName.trim().length > 0
              ));
            }
          }
          const updatedNames = [...new Set([
            trimmedName,
            ...previousNames.filter((savedName) => savedName !== previousName && savedName !== trimmedName),
          ])].slice(0, 5);
          const activeProfileId = await AsyncStorage.getItem('@wallnance_active_player_profile');
          if (activeProfileId) await updatePlayerProfile(activeProfileId, { name: trimmedName });
          else await AsyncStorage.setItem(PLAYER_NAMES_KEY, JSON.stringify(updatedNames));
        } catch (syncError) {
          console.error('Could not sync the renamed player with saved profiles:', syncError);
        }
      }
      return true;
    } catch (error) {
      console.error('Error saving company name:', error);
      set({ error: error instanceof Error ? error.message : 'Failed to save company name' });
      return false;
    }
  },
}));

let initialization: Promise<void> | null = null;

export function useCompanyName() {
  const state = useCompanyNameStore();

  useEffect(() => {
    if (useCompanyNameStore.getState().isLoaded) return;
    if (!initialization) {
      initialization = AsyncStorage.getItem(COMPANY_NAME_KEY)
        .then((companyName) => useCompanyNameStore.setState({ companyName, error: null }))
        .catch((error: unknown) => {
          console.error('Error loading company name:', error);
          useCompanyNameStore.setState({ error: 'Failed to load company name' });
        })
        .finally(() => {
          useCompanyNameStore.setState({ isLoading: false, isLoaded: true });
          initialization = null;
        });
    }
  }, []);

  return {
    companyName: state.companyName,
    isLoading: state.isLoading,
    error: state.error,
    setCompanyName: state.setCompanyName,
  };
}
