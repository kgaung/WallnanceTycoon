import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const WINTER_EVENT_ORNAMENTS_REQUIRED = 5;
export const WINTER_EVENT_COIN_REWARD = 2500;

interface ChristmasEventProgress {
  ornaments: number;
  claimedChallenges: Record<string, string[]>;
  giftClaimed: boolean;
}

const createEmptyProgress = (): ChristmasEventProgress => ({
  ornaments: 0,
  claimedChallenges: {},
  giftClaimed: false,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseProgress(serialized: string | null): ChristmasEventProgress {
  if (!serialized) return createEmptyProgress();

  const parsed: unknown = JSON.parse(serialized);
  if (
    !isRecord(parsed) ||
    !Number.isSafeInteger(parsed.ornaments) ||
    (parsed.ornaments as number) < 0 ||
    typeof parsed.giftClaimed !== 'boolean' ||
    !isRecord(parsed.claimedChallenges)
  ) {
    throw new Error('Saved Winter Festival progress is invalid.');
  }

  const claimedChallenges: Record<string, string[]> = {};
  for (const [date, challengeIds] of Object.entries(parsed.claimedChallenges)) {
    if (!Array.isArray(challengeIds) || challengeIds.some((id) => typeof id !== 'string')) {
      throw new Error(`Saved Winter Festival claims are invalid for ${date}.`);
    }
    claimedChallenges[date] = challengeIds;
  }

  return {
    ornaments: parsed.ornaments as number,
    claimedChallenges,
    giftClaimed: parsed.giftClaimed,
  };
}

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function useChristmasEvent() {
  const year = new Date().getFullYear();
  const storageKey = `@wallnance_winter_festival_${year}`;
  const [progress, setProgress] = useState(createEmptyProgress);
  const [isLoading, setIsLoading] = useState(true);
  const [isClaiming, setIsClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const progressRef = useRef(progress);
  const claimInFlight = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((serialized) => {
        const loaded = parseProgress(serialized);
        if (!active) return;
        progressRef.current = loaded;
        setProgress(loaded);
        setIsLoading(false);
      })
      .catch((loadError) => {
        console.error('Could not load Winter Festival progress:', loadError);
        if (!active) return;
        setError('Winter Festival progress could not be loaded.');
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storageKey]);

  const claimOrnament = useCallback(async (challengeId: string): Promise<boolean> => {
    if (isLoading || error || claimInFlight.current) return false;

    const dateKey = getLocalDateKey(new Date());
    const current = progressRef.current;
    const todayClaims = current.claimedChallenges[dateKey] ?? [];
    if (todayClaims.includes(challengeId)) return false;

    claimInFlight.current = true;
    setIsClaiming(true);
    try {
      const next: ChristmasEventProgress = {
        ...current,
        ornaments: current.ornaments + 1,
        claimedChallenges: {
          ...current.claimedChallenges,
          [dateKey]: [...todayClaims, challengeId],
        },
      };
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      progressRef.current = next;
      setProgress(next);
      setError(null);
      return true;
    } catch (saveError) {
      console.error('Could not save Winter Festival ornament:', saveError);
      setError('Could not save your ornament. Please try again.');
      return false;
    } finally {
      claimInFlight.current = false;
      setIsClaiming(false);
    }
  }, [error, isLoading, storageKey]);

  const claimGift = useCallback(async (
    creditCoins: (coins: number, wlc: number, idempotencyKey: string) => Promise<void>
  ): Promise<boolean> => {
    if (
      isLoading ||
      error ||
      claimInFlight.current ||
      progressRef.current.giftClaimed ||
      progressRef.current.ornaments < WINTER_EVENT_ORNAMENTS_REQUIRED
    ) {
      return false;
    }

    claimInFlight.current = true;
    setIsClaiming(true);
    try {
      await creditCoins(WINTER_EVENT_COIN_REWARD, 0, `winter-festival-gift:${year}`);
      const next = { ...progressRef.current, giftClaimed: true };
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      progressRef.current = next;
      setProgress(next);
      setError(null);
      return true;
    } catch (giftError) {
      console.error('Could not claim the Winter Festival gift:', giftError);
      setError('Could not claim your Winter Festival gift. Please try again.');
      return false;
    } finally {
      claimInFlight.current = false;
      setIsClaiming(false);
    }
  }, [error, isLoading, storageKey, year]);

  return { progress, isLoading, isClaiming, error, claimOrnament, claimGift };
}
