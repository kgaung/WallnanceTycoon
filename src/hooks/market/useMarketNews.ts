import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export interface NewsItem {
  id: string;
  timestamp: Date;
  coin: string;
  headline: string;
  emoji: string;
  impact: number;
  type: 'positive' | 'negative' | 'neutral';
  applied?: boolean;
}

const NEWS_STORAGE_KEY = '@wallnance_market_news';
const MAX_NEWS_ITEMS = 30;

const HEADLINE_TEMPLATES = {
  positive: [
    { template: '{coin} hits a new high after {reason}!', impact: 15 },
    { template: 'Demand for {coin} rises following {reason}!', impact: 25 },
    { template: '{coin} partners with a major tech company!', impact: 20 },
    { template: 'Investors rally behind {coin} after {reason}!', impact: 18 },
    { template: '{coin} is trending across the market!', impact: 12 },
  ],
  negative: [
    { template: '{coin} falls as large holders sell!', impact: -15 },
    { template: 'Security concerns weigh on {coin}!', impact: -20 },
    { template: '{coin} faces new regulatory scrutiny!', impact: -25 },
    { template: 'Investors reduce exposure to {coin}!', impact: -18 },
    { template: 'A reported bug pressures {coin}!', impact: -22 },
  ],
  neutral: [
    { template: '{coin} announces a platform update', impact: 5 },
    { template: 'The {coin} community continues to grow', impact: 4 },
    { template: 'Analysts publish a new outlook for {coin}', impact: -3 },
    { template: '{coin} expands its development team', impact: 2 },
  ],
};

const REASONS = [
  'a new product launch',
  'growing community activity',
  'a major exchange listing',
  'stronger trading volume',
  'a successful network upgrade',
];

const COINS = [
  { name: 'CrypTofu', emoji: '🍣' },
  { name: 'SoyETH', emoji: '🌱' },
  { name: 'BitRice', emoji: '🍚' },
  { name: 'DogeBean', emoji: '🐶' },
  { name: 'BobaCoin', emoji: '🧋' },
  { name: 'NyanCash', emoji: '😺' },
  { name: 'UniYen', emoji: '🦄' },
  { name: 'StakeToken', emoji: '🥩' },
  { name: 'MindCoin', emoji: '🧠' },
  { name: 'ToiletPaper', emoji: '🧻' },
  { name: 'BooBux', emoji: '👻' },
  { name: 'PizzaFi', emoji: '🍕' },
  { name: 'NinjaSwap', emoji: '🥷' },
  { name: 'AlienFi', emoji: '🛸' },
  { name: 'PlayVerse', emoji: '🎮' },
  { name: 'MossChain', emoji: '🌿' },
  { name: 'HoneyDrop', emoji: '🍯' },
  { name: 'AcornAI', emoji: '🌰' },
  { name: 'LanternPay', emoji: '🏮' },
  { name: 'PuddleSwap', emoji: '🫧' },
  { name: 'CloudHop', emoji: '☁️' },
  { name: 'PebbleCoin', emoji: '🪨' },
  { name: 'Sunbeam', emoji: '☀️' },
  { name: 'CozyVerse', emoji: '🪴' },
  { name: 'MapleChain', emoji: '🍁' },
];

interface MarketNewsState {
  news: NewsItem[];
  hydrated: boolean;
  setNews: (news: NewsItem[]) => void;
  setHydrated: (hydrated: boolean) => void;
}

const useMarketNewsStore = create<MarketNewsState>((set) => ({
  news: [],
  hydrated: false,
  setNews: (news) => set({ news }),
  setHydrated: (hydrated) => set({ hydrated }),
}));

let hydrationPromise: Promise<void> | null = null;
let newsFeedUsers = 0;
let newsInterval: ReturnType<typeof setInterval> | null = null;

async function hydrateNews(): Promise<void> {
  if (useMarketNewsStore.getState().hydrated) return;
  if (!hydrationPromise) {
    hydrationPromise = (async () => {
      try {
        const storedNews = await AsyncStorage.getItem(NEWS_STORAGE_KEY);
        if (storedNews) {
          const parsed: unknown = JSON.parse(storedNews);
          if (!Array.isArray(parsed)) throw new Error('Saved market news is not a list.');
          useMarketNewsStore.getState().setNews(
            parsed.map((item) => ({
              ...item,
              timestamp: new Date(item.timestamp),
            })),
          );
        }
      } catch (error) {
        console.error('Error loading market news:', error);
      } finally {
        useMarketNewsStore.getState().setHydrated(true);
      }
    })();
  }
  await hydrationPromise;
}

async function persistNews(news: NewsItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(news));
  } catch (error) {
    console.error('Error saving market news:', error);
  }
}

async function generateNews(count: number): Promise<void> {
  await hydrateNews();
  const generated: NewsItem[] = [];

  for (let index = 0; index < count; index += 1) {
    const type = Math.random() > 0.6 ? 'positive' : Math.random() > 0.3 ? 'negative' : 'neutral';
    const coin = COINS[Math.floor(Math.random() * COINS.length)];
    const templateList = HEADLINE_TEMPLATES[type];
    const template = templateList[Math.floor(Math.random() * templateList.length)];
    const reason = REASONS[Math.floor(Math.random() * REASONS.length)];
    const headline = template.template
      .replace('{coin}', coin.name)
      .replace('{reason}', reason);

    generated.push({
      id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date(),
      coin: coin.name,
      headline,
      emoji: coin.emoji,
      impact: template.impact,
      type,
      applied: false,
    });
  }

  const updatedNews = [...generated, ...useMarketNewsStore.getState().news].slice(0, MAX_NEWS_ITEMS);
  useMarketNewsStore.getState().setNews(updatedNews);
  await persistNews(updatedNews);
}

function getActiveImpacts(): Record<string, number> {
  const currentNews = useMarketNewsStore.getState().news;
  const impacts: Record<string, number> = {};
  let hasNewImpact = false;
  const updatedNews = currentNews.map((item) => {
    if (item.applied) return item;
    hasNewImpact = true;
    const age = Date.now() - new Date(item.timestamp).getTime();
    if (age >= 0 && age <= 60_000) {
      impacts[item.coin] = (impacts[item.coin] ?? 0) + item.impact;
    }
    return { ...item, applied: true };
  });

  if (hasNewImpact) {
    useMarketNewsStore.getState().setNews(updatedNews);
    void persistNews(updatedNews);
  }
  return impacts;
}

function startNewsFeed(): () => void {
  newsFeedUsers += 1;
  void hydrateNews();

  if (!newsInterval) {
    newsInterval = setInterval(() => {
      if (useMarketNewsStore.getState().hydrated) void generateNews(1);
    }, 30_000);
  }

  return () => {
    newsFeedUsers = Math.max(0, newsFeedUsers - 1);
    if (newsFeedUsers === 0 && newsInterval) {
      clearInterval(newsInterval);
      newsInterval = null;
    }
  };
}

export function useMarketNews() {
  const news = useMarketNewsStore((state) => state.news);

  useEffect(() => startNewsFeed(), []);

  return {
    news,
    generateNews,
    getActiveImpacts,
  };
}
