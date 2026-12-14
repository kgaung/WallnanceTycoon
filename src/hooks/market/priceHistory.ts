import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export interface PriceHistoryPoint {
  timestamp: number;
  price: number;
}

type MarketAssetType = 'coin' | 'stock';
type PriceHistory = Record<string, PriceHistoryPoint[]>;

const HISTORY_STORAGE_KEY = '@wallnance_market_price_history';
const SAMPLE_INTERVAL_MS = 10_000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;
const HISTORY_RETENTION_MS = 30 * ONE_DAY_MS;
const EMPTY_HISTORY: PriceHistoryPoint[] = [];

interface PriceHistoryState {
  history: PriceHistory;
}

const usePriceHistoryStore = create<PriceHistoryState>(() => ({ history: {} }));
let historyLoadPromise: Promise<void> | null = null;
let persistTimeout: ReturnType<typeof setTimeout> | null = null;

function compactHistory(points: PriceHistoryPoint[], now: number): PriceHistoryPoint[] {
  const cutoff = now - HISTORY_RETENTION_MS;
  const buckets = new Map<number, PriceHistoryPoint>();

  for (const point of points) {
    if (point.timestamp < cutoff || point.timestamp > now || point.price <= 0) continue;

    const age = now - point.timestamp;
    const interval = age <= ONE_HOUR_MS ? SAMPLE_INTERVAL_MS : age <= ONE_DAY_MS ? 5 * 60_000 : ONE_HOUR_MS;
    const bucket = Math.floor(point.timestamp / interval);
    const existing = buckets.get(bucket);
    if (!existing || point.timestamp > existing.timestamp) buckets.set(bucket, point);
  }

  return [...buckets.values()].sort((a, b) => a.timestamp - b.timestamp);
}

function loadPriceHistory(): Promise<void> {
  if (!historyLoadPromise) {
    historyLoadPromise = AsyncStorage.getItem(HISTORY_STORAGE_KEY)
      .then((stored) => {
        if (!stored) return;
        const parsed: unknown = JSON.parse(stored);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          throw new Error('Saved market price history is not an object.');
        }

        const now = Date.now();
        const history: PriceHistory = {};
        for (const [key, value] of Object.entries(parsed)) {
          if (!Array.isArray(value)) continue;
          const validPoints = value.filter((point): point is PriceHistoryPoint => (
            typeof point === 'object' &&
            point !== null &&
            'timestamp' in point &&
            typeof point.timestamp === 'number' &&
            Number.isFinite(point.timestamp) &&
            'price' in point &&
            typeof point.price === 'number' &&
            Number.isFinite(point.price) &&
            point.price > 0
          ));
          history[key] = compactHistory(validPoints, now);
        }
        usePriceHistoryStore.setState({ history });
      })
      .catch((error) => {
        console.error('Error loading market price history:', error);
      });
  }
  return historyLoadPromise;
}

function schedulePriceHistorySave(): void {
  if (persistTimeout) return;
  persistTimeout = setTimeout(() => {
    persistTimeout = null;
    void AsyncStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(usePriceHistoryStore.getState().history),
    ).catch((error) => {
      console.error('Error saving market price history:', error);
    });
  }, 15_000);
}

export function getMarketPriceHistoryKey(type: MarketAssetType, id: string | number): string {
  return `${type}:${id}`;
}

export function useMarketPriceHistory(key: string | null): PriceHistoryPoint[] {
  return usePriceHistoryStore((state) => (key ? state.history[key] ?? EMPTY_HISTORY : EMPTY_HISTORY));
}

export function recordMarketPriceHistory(
  type: MarketAssetType,
  assets: Array<{ id: string | number | null; price: number }>,
): void {
  const timestamp = Date.now();
  void loadPriceHistory().then(() => {
    const currentHistory = usePriceHistoryStore.getState().history;
    let updatedHistory: PriceHistory | null = null;

    for (const asset of assets) {
      if (asset.id === null || !Number.isFinite(asset.price) || asset.price <= 0) continue;
      const key = getMarketPriceHistoryKey(type, asset.id);
      const existing = (updatedHistory ?? currentHistory)[key] ?? [];
      const lastPoint = existing[existing.length - 1];
      if (lastPoint && timestamp >= lastPoint.timestamp && timestamp - lastPoint.timestamp < SAMPLE_INTERVAL_MS) {
        continue;
      }

      if (!updatedHistory) updatedHistory = { ...currentHistory };
      updatedHistory[key] = compactHistory(
        [...existing, { timestamp, price: asset.price }],
        timestamp,
      );
    }

    if (updatedHistory) {
      usePriceHistoryStore.setState({ history: updatedHistory });
      schedulePriceHistorySave();
    }
  });
}

export function preloadMarketPriceHistory(): void {
  void loadPriceHistory();
}
