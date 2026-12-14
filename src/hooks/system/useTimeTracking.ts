import { useEffect } from 'react';
import { create } from 'zustand';
import { STORAGE_KEYS, saveGameData, loadGameData } from '@/utils/saveGame';

const MINUTES_PER_EVENT = 5;
const MAX_EVENTS_PER_DAY = 10;
const MAX_EVENTS_PER_MONTH = 300;

const getLocalDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const getLocalMonthKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

interface EventsCount {
  daily: number;
  monthly: number;
  lastResetDate: string;  // YYYY-MM-DD
  lastResetMonth: string; // YYYY-MM
}

interface TimeTrackingStore {
  lastVisit: string | null;
  eventsCount: EventsCount;
  isLoaded: boolean;
  setLastVisit: (v: string) => void;
  setEventsCount: (v: EventsCount) => void;
  setLoaded: (v: boolean) => void;
}

export interface TimeTrackingResult {
  missedMinutes: number;
  newEvents: number;
  totalEventsToday: number;
  totalEventsThisMonth: number;
}

const DEFAULT_EVENTS: EventsCount = {
  daily: 0,
  monthly: 0,
  lastResetDate: getLocalDateKey(new Date()),
  lastResetMonth: getLocalMonthKey(new Date()),
};

// ✅ Zustand store — replaces useState, persists across re-renders
const useTimeStore = create<TimeTrackingStore>((set) => ({
  lastVisit: null,
  eventsCount: DEFAULT_EVENTS,
  isLoaded: false,
  setLastVisit: (lastVisit) => set({ lastVisit }),
  setEventsCount: (eventsCount) => set({ eventsCount }),
  setLoaded: (isLoaded) => set({ isLoaded }),
}));

export function useTimeTracking() {
  const {
    lastVisit,
    eventsCount,
    isLoaded,
    setLastVisit,
    setEventsCount,
    setLoaded,
  } = useTimeStore();

  useEffect(() => {
    if (!isLoaded) initTimeTracking();

    return () => {
      // ✅ Save timestamp on unmount
      const now = new Date().toISOString();
      saveGameData(STORAGE_KEYS.LAST_VISIT, now);
      setLastVisit(now);
    };
  }, [isLoaded]);

  const initTimeTracking = async () => {
    const savedVisit = await loadGameData<string | null>(
      STORAGE_KEYS.LAST_VISIT,
      null
    );
    const savedEvents = await loadGameData<EventsCount>(
      STORAGE_KEYS.EVENTS_COUNT,
      DEFAULT_EVENTS
    );

    const now = new Date();
    const todayStr = getLocalDateKey(now);
    const monthStr = getLocalMonthKey(now);

    // ✅ Auto-reset daily/monthly based on stored date — fixes broken reset
    let resetEvents = { ...savedEvents };
    if (savedEvents.lastResetDate !== todayStr) {
      resetEvents = { ...resetEvents, daily: 0, lastResetDate: todayStr };
    }
    if (savedEvents.lastResetMonth !== monthStr) {
      resetEvents = { ...resetEvents, monthly: 0, lastResetMonth: monthStr };
    }

    setEventsCount(resetEvents);

    if (savedVisit) {
      setLastVisit(savedVisit);
      const result = calculateMissedTime(new Date(savedVisit), resetEvents);
      const newDaily = Math.min(
        resetEvents.daily + result.newEvents,
        MAX_EVENTS_PER_DAY
      );
      const newMonthly = Math.min(
        resetEvents.monthly + result.newEvents,
        MAX_EVENTS_PER_MONTH
      );
      const updatedEvents: EventsCount = {
        ...resetEvents,
        daily: newDaily,
        monthly: newMonthly,
      };
      setEventsCount(updatedEvents);
      await saveGameData(STORAGE_KEYS.EVENTS_COUNT, updatedEvents);
    }

    setLoaded(true);
  };

  // ✅ Pure sync function — no async, easy to test
  const calculateMissedTime = (
    lastVisitDate: Date,
    counts: EventsCount = eventsCount
  ): TimeTrackingResult => {
    const now = new Date();
    const diffMinutes = Math.floor(
      (now.getTime() - lastVisitDate.getTime()) / (1000 * 60)
    );
    const newEvents = Math.min(
      Math.floor(diffMinutes / MINUTES_PER_EVENT),
      MAX_EVENTS_PER_DAY
    );
    return {
      missedMinutes: diffMinutes,
      newEvents,
      totalEventsToday: counts.daily,
      totalEventsThisMonth: counts.monthly,
    };
  };

  return {
    lastVisit: lastVisit ? new Date(lastVisit) : null,
    eventsCount,
    isLoading: !isLoaded,
    calculateMissedTime: (date: Date) => calculateMissedTime(date),
  };
}
