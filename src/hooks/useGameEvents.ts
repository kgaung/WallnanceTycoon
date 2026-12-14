import { useState, useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameEvent } from '@/src/types/game';

const EVENTS_STORAGE_KEY = '@wallnance_game_events';
const EVENT_REFRESH_INTERVAL = 60_000;

const createSampleEvents = (now: Date): GameEvent[] => {
  const timestamp = now.getTime();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  return [
    {
      id: 'crypto_winter',
      title: 'Crypto Winter',
      description: 'A bearish market is testing every tycoon. CrypTofu, BitRice, and SoyETH are trading at a discount, with reduced fees.',
      emoji: '❄️',
      type: 'market_crash',
      startTime: new Date(timestamp - 15 * 60 * 1000),
      endTime: new Date(timestamp + 2 * hour),
      isActive: true,
      effects: {
        coinMultipliers: { CrypTofu: 0.8, BitRice: 0.8, SoyETH: 0.8 },
        tradingFeeDiscount: 0.5,
      },
    },
    {
      id: 'meme_mania',
      title: 'Meme Coin Mania',
      description: 'DogeBean, NyanCash, and ToiletPaper are drawing a crowd. Challenge rewards are boosted while this market is live.',
      emoji: '🚀',
      type: 'bull_run',
      startTime: new Date(timestamp + 3 * hour),
      endTime: new Date(timestamp + 6 * hour),
      isActive: false,
      effects: {
        coinMultipliers: { DogeBean: 1.5, NyanCash: 1.5, ToiletPaper: 1.5 },
        bonusRewards: 1.5,
      },
    },
    {
      id: 'trading_sprint',
      title: 'Trading Sprint',
      description: 'Make your next market moves count and earn a limited-time reward boost.',
      emoji: '⚡',
      type: 'challenge',
      startTime: new Date(timestamp + 8 * hour),
      endTime: new Date(timestamp + 10 * hour),
      isActive: false,
      effects: { bonusRewards: 1.5 },
    },
    {
      id: 'learning_week',
      title: 'Learning Week',
      description: 'Build your trading knowledge and earn double reward points on lessons and daily missions.',
      emoji: '🎓',
      type: 'special_offer',
      startTime: new Date(timestamp + day),
      endTime: new Date(timestamp + 7 * day),
      isActive: false,
      effects: { bonusRewards: 2 },
    },
  ];
};

const withCurrentStatus = (events: GameEvent[], now: Date): GameEvent[] =>
  events.map((event) => ({
    ...event,
    isActive: now >= event.startTime && now < event.endTime,
  }));

const haveEventsRemaining = (events: GameEvent[], now: Date): boolean =>
  events.some((event) => event.endTime.getTime() > now.getTime());

export function useGameEvents() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [activeEvents, setActiveEvents] = useState<GameEvent[]>([]);
  const eventsRef = useRef<GameEvent[]>([]);

  const applyEvents = useCallback((nextEvents: GameEvent[]) => {
    eventsRef.current = nextEvents;
    setEvents(nextEvents);
    setActiveEvents(nextEvents.filter((event) => event.isActive));
  }, []);

  const loadEvents = useCallback(async () => {
    const now = new Date();
    try {
      const stored = await AsyncStorage.getItem(EVENTS_STORAGE_KEY);
      let loadedEvents: GameEvent[];

      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
          throw new Error('Saved game events are invalid.');
        }

        const hydrated = (parsed as GameEvent[]).map((event) => ({
          ...event,
          startTime: new Date(event.startTime),
          endTime: new Date(event.endTime),
        }));
        const validEvents = hydrated.every(
          (event) =>
            typeof event.id === 'string' &&
            Number.isFinite(event.startTime.getTime()) &&
            Number.isFinite(event.endTime.getTime()) &&
            event.endTime > event.startTime
        );

        loadedEvents = validEvents && haveEventsRemaining(hydrated, now)
          ? hydrated
          : createSampleEvents(now);
      } else {
        loadedEvents = createSampleEvents(now);
      }

      const currentEvents = withCurrentStatus(loadedEvents, now);
      applyEvents(currentEvents);
      await AsyncStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(currentEvents));
    } catch (error) {
      console.error('Error loading game events:', error);
      const fallbackEvents = withCurrentStatus(createSampleEvents(now), now);
      applyEvents(fallbackEvents);
      try {
        await AsyncStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(fallbackEvents));
      } catch (saveError) {
        console.error('Error saving default game events:', saveError);
      }
    }
  }, [applyEvents]);

  const updateEventStatus = useCallback(async () => {
    const now = new Date();
    const currentEvents = eventsRef.current;
    if (currentEvents.length === 0) return;

    const scheduledEvents = haveEventsRemaining(currentEvents, now)
      ? currentEvents
      : createSampleEvents(now);
    const updatedEvents = withCurrentStatus(scheduledEvents, now);
    const statusChanged = updatedEvents.some(
      (event, index) =>
        event.isActive !== currentEvents[index]?.isActive ||
        event.id !== currentEvents[index]?.id
    );

    if (!statusChanged) return;

    applyEvents(updatedEvents);
    await AsyncStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(updatedEvents));
  }, [applyEvents]);

  useEffect(() => {
    void loadEvents();
    const interval = setInterval(() => {
      updateEventStatus().catch((error) => {
        console.error('Error updating game event status:', error);
      });
    }, EVENT_REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [loadEvents, updateEventStatus]);

  const getEventMultiplier = (coinName: string): number =>
    activeEvents.reduce(
      (multiplier, event) =>
        event.effects.coinMultipliers?.[coinName]
          ? multiplier * event.effects.coinMultipliers[coinName]
          : multiplier,
      1
    );

  const getTradingFeeDiscount = (): number =>
    activeEvents.reduce(
      (discount, event) =>
        Math.max(discount, event.effects.tradingFeeDiscount ?? 0),
      0
    );

  const getBonusRewardMultiplier = (): number =>
    activeEvents.reduce(
      (multiplier, event) => multiplier * (event.effects.bonusRewards ?? 1),
      1
    );

  return {
    events,
    activeEvents,
    getEventMultiplier,
    getTradingFeeDiscount,
    getBonusRewardMultiplier,
    updateEventStatus,
  };
}
