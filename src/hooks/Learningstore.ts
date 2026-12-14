import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const POINTS_TO_WLC_RATE = 75;
export const POINTS_TO_COINS_RATE = 15;

const LEARNING_STORAGE_KEY = '@wallnance_learning';

interface LearningStore {
  totalPoints: number;
  isHydrated: boolean;
}

export const useLearningStore = create<LearningStore>(() => ({
  totalPoints: 0,
  isHydrated: false,
}));

let hydrationPromise: Promise<void> | null = null;
let pointUpdates: Promise<void> = Promise.resolve();

export const hydrateLearningPoints = async (): Promise<void> => {
  if (useLearningStore.getState().isHydrated) return;

  if (!hydrationPromise) {
    hydrationPromise = (async () => {
      const stored = await AsyncStorage.getItem(LEARNING_STORAGE_KEY);
      let totalPoints = 0;

      if (stored) {
        const data: unknown = JSON.parse(stored);
        const storedPoints =
          data && typeof data === 'object' ? Reflect.get(data, 'totalPoints') : undefined;
        if (
          typeof storedPoints !== 'number' ||
          !Number.isSafeInteger(storedPoints) ||
          storedPoints < 0
        ) {
          throw new Error('Saved learning points are invalid.');
        }
        totalPoints = storedPoints;
      }

      useLearningStore.setState({ totalPoints, isHydrated: true });
    })().catch((error) => {
      hydrationPromise = null;
      throw error;
    });
  }

  await hydrationPromise;
};

const serializePointUpdate = <T>(update: () => Promise<T>): Promise<T> => {
  const result = pointUpdates.then(update, update);
  pointUpdates = result.then(
    () => undefined,
    () => undefined
  );
  return result;
};

export const addLearningPoints = async (delta: number): Promise<number> => {
  if (!Number.isSafeInteger(delta)) {
    throw new Error('Learning point changes must be whole numbers.');
  }

  await hydrateLearningPoints();

  return serializePointUpdate(async () => {
    const currentPoints = useLearningStore.getState().totalPoints;
    const nextPoints = currentPoints + delta;

    if (!Number.isSafeInteger(nextPoints) || nextPoints < 0) {
      throw new Error('Learning point balance cannot be negative.');
    }

    await AsyncStorage.setItem(
      LEARNING_STORAGE_KEY,
      JSON.stringify({ totalPoints: nextPoints })
    );
    useLearningStore.setState({ totalPoints: nextPoints });
    return nextPoints;
  });
};

export const exchangePointsForWLC = async (
  points: number
): Promise<number | null> => {
  if (!Number.isSafeInteger(points) || points <= 0) return null;

  await hydrateLearningPoints();

  return serializePointUpdate(async () => {
    const currentPoints = useLearningStore.getState().totalPoints;
    const pointsAvailable = Math.min(points, currentPoints);
    const wlcAmount = Math.floor(pointsAvailable / POINTS_TO_WLC_RATE);

    if (wlcAmount <= 0) return null;

    const pointsSpent = wlcAmount * POINTS_TO_WLC_RATE;
    const nextPoints = currentPoints - pointsSpent;

    await AsyncStorage.setItem(
      LEARNING_STORAGE_KEY,
      JSON.stringify({ totalPoints: nextPoints })
    );
    useLearningStore.setState({ totalPoints: nextPoints });

    return wlcAmount;
  });
};
