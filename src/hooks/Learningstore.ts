import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Constants ─────────────────────────────────────────────────────────────────
export const POINTS_TO_WLC_RATE   = 75;
export const POINTS_TO_COINS_RATE = 15;

const LEARNING_STORAGE_KEY = '@wallnance_learning';

// ── Shared Zustand store ──────────────────────────────────────────────────────
interface LearningStore {
  totalPoints: number;
  setTotalPoints: (pts: number) => void;
}

export const useLearningStore = create<LearningStore>((set) => ({
  totalPoints: 0,
  setTotalPoints: (pts) => set({ totalPoints: pts }),
}));

// ── Standalone exchange function (no hook, no closure) ────────────────────────
export const exchangePointsForWLC = async (points: number): Promise<number | null> => {
  const currentPoints = useLearningStore.getState().totalPoints;
  if (points <= 0 || points > currentPoints) return null;

  const wlcAmount = Math.floor(points / POINTS_TO_WLC_RATE);
  if (wlcAmount <= 0) return null;

  const remaining = currentPoints - points;
  useLearningStore.setState({ totalPoints: remaining });

  try {
    const stored = await AsyncStorage.getItem(LEARNING_STORAGE_KEY);
    const data = stored ? JSON.parse(stored) : {};
    await AsyncStorage.setItem(
      LEARNING_STORAGE_KEY,
      JSON.stringify({ ...data, totalPoints: remaining })
    );
  } catch (e) {
    console.error('Error persisting points after exchange:', e);
  }

  return wlcAmount;
};