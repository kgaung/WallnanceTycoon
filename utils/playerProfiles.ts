import AsyncStorage from '@react-native-async-storage/async-storage';

export const PLAYER_PROFILES_KEY = '@wallnance_player_profiles';
export const ACTIVE_PLAYER_PROFILE_KEY = '@wallnance_active_player_profile';
export const PLAYER_NAMES_KEY = '@wallnance_player_names';

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: string;
  createdAt: string;
}

const DEFAULT_AVATAR_ID = 'mina';

const normalizeProfiles = (value: unknown): PlayerProfile[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (typeof entry === 'string' && entry.trim()) {
      const name = entry.trim();
      return [{ id: `player-${encodeURIComponent(name).toLowerCase()}`, name, avatarId: DEFAULT_AVATAR_ID, createdAt: new Date(0).toISOString() }];
    }
    if (typeof entry !== 'object' || entry === null) return [];
    const candidate = entry as Partial<PlayerProfile>;
    if (typeof candidate.name !== 'string' || !candidate.name.trim()) return [];
    return [{
      id: typeof candidate.id === 'string' && candidate.id ? candidate.id : `player-${index}-${encodeURIComponent(candidate.name).toLowerCase()}`,
      name: candidate.name.trim(),
      avatarId: typeof candidate.avatarId === 'string' ? candidate.avatarId : DEFAULT_AVATAR_ID,
      createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : new Date(0).toISOString(),
    }];
  });
};

export async function loadPlayerProfiles(): Promise<PlayerProfile[]> {
  const [profilesJson, legacyNamesJson, legacyGameDataJson, companyName] = await Promise.all([
    AsyncStorage.getItem(PLAYER_PROFILES_KEY),
    AsyncStorage.getItem(PLAYER_NAMES_KEY),
    AsyncStorage.getItem('gameData'),
    AsyncStorage.getItem('@wallnance_company_name'),
  ]);

  if (profilesJson) {
    const profiles = normalizeProfiles(JSON.parse(profilesJson));
    if (profilesJson !== JSON.stringify(profiles)) {
      await AsyncStorage.setItem(PLAYER_PROFILES_KEY, JSON.stringify(profiles));
    }
    return profiles;
  }

  let savedName = companyName?.trim() ?? '';
  if (legacyGameDataJson) {
    try {
      const gameData: unknown = JSON.parse(legacyGameDataJson);
      if (typeof gameData === 'object' && gameData !== null && 'playerName' in gameData && typeof gameData.playerName === 'string') {
        savedName = gameData.playerName.trim() || savedName;
      }
    } catch (error) {
      console.error('Could not read legacy saved player name:', error);
    }
  }

  let legacyNames: string[] = [];
  try {
    const parsed: unknown = legacyNamesJson ? JSON.parse(legacyNamesJson) : [];
    if (Array.isArray(parsed)) legacyNames = parsed.filter((name): name is string => typeof name === 'string' && name.trim()).map((name) => name.trim());
  } catch (error) {
    console.error('Could not read legacy player list:', error);
  }

  const names = [...new Set([savedName, ...legacyNames].filter(Boolean))].slice(0, 5);
  const profiles = names.map((name, index) => ({
    id: `player-${encodeURIComponent(name).toLowerCase()}`,
    name,
    avatarId: DEFAULT_AVATAR_ID,
    createdAt: name === savedName ? new Date(0).toISOString() : new Date(Date.now() + index).toISOString(),
  }));
  await AsyncStorage.setItem(PLAYER_PROFILES_KEY, JSON.stringify(profiles));
  if (savedName) {
    const active = profiles.find((profile) => profile.name === savedName);
    if (active) await AsyncStorage.setItem(ACTIVE_PLAYER_PROFILE_KEY, active.id);
  }
  return profiles;
}

export async function savePlayerProfiles(profiles: PlayerProfile[]): Promise<void> {
  await AsyncStorage.setItem(PLAYER_PROFILES_KEY, JSON.stringify(profiles));
}

export async function updatePlayerProfile(profileId: string, updates: Partial<Pick<PlayerProfile, 'name' | 'avatarId'>>): Promise<PlayerProfile[]> {
  const profiles = await loadPlayerProfiles();
  const updated = profiles.map((profile) => profile.id === profileId ? { ...profile, ...updates } : profile);
  await savePlayerProfiles(updated);
  await AsyncStorage.setItem(PLAYER_NAMES_KEY, JSON.stringify(updated.map((profile) => profile.name)));
  return updated;
}

export async function createPlayerProfile(name: string): Promise<PlayerProfile> {
  const trimmedName = name.trim();
  if (trimmedName.length < 3) throw new Error('Player name must be at least 3 characters.');
  const profiles = await loadPlayerProfiles();
  if (profiles.length >= 5) throw new Error('You can save up to five player profiles.');
  if (profiles.some((profile) => profile.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase())) {
    throw new Error('A player with this name already exists. Choose a different name.');
  }
  const profile: PlayerProfile = {
    id: `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: trimmedName,
    avatarId: DEFAULT_AVATAR_ID,
    createdAt: new Date().toISOString(),
  };
  const updated = [profile, ...profiles];
  await savePlayerProfiles(updated);
  await AsyncStorage.setItem(PLAYER_NAMES_KEY, JSON.stringify(updated.map((player) => player.name)));
  return profile;
}

export async function getPlayerProfiles(): Promise<PlayerProfile[]> {
  return loadPlayerProfiles();
}

export async function setActivePlayerAvatar(avatarId: string): Promise<void> {
  const profileId = await AsyncStorage.getItem(ACTIVE_PLAYER_PROFILE_KEY);
  if (!profileId) return;
  await updatePlayerProfile(profileId, { avatarId });
}

export function createNewProfileId(name: string): string {
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
