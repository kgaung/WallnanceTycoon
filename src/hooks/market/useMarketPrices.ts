// hooks/useMarketPrices.ts
import { Key, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMarketNews } from './useMarketNews';
import { create } from 'zustand';

type MarketItem = {
  total_volume?: number;
  current_price: number;
  category: string;
  id: Key | null | 100000;
  emoji: string;
  name: string;
  ticker: string;
  price: number;
  change: number;
  direction: 'up' | 'down' | 'same';
  momentum?: number;
  volatility?: number;
  high24h?: number;
  low24h?: number;
  volume24h?: number;
  priceChangePercentage24h?: number;
  newsMultiplier?: number;
};

const updatePrice = (coin: MarketItem) => {
  const momentum = coin.momentum ?? 0;
  const volatility = coin.volatility ?? 1;
  const noise = (Math.random() - 0.5) * volatility;
  const newMomentum = momentum * 0.85 + noise; // decay + new noise
  const change = parseFloat(newMomentum.toFixed(2));
  return {
    ...coin,
    price: Math.max(0.01, coin.price * (1 + change / 100)),
    change,
    momentum: newMomentum,
    direction: change > 0 ? 'up' : change < 0 ? 'down' : 'same'
  };
};

const defaultPrices: MarketItem[] = [
  {
    id: '1',
    emoji: '🍣',
    name: 'CrypTofu',
    ticker: 'CTF',
    price: 0,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '2',
    emoji: '🌱',
    name: 'SoyETH',
    ticker: 'SETH',
    price: 10000,
    change: 0,
    direction: 'same',
    category: 'Layer1',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '3',
    emoji: '🍚',
    name: 'BitRice',
    ticker: 'BRC',
    price: 20000,
    change: 0,
    direction: 'same',
    category: 'Meta',
    total_volume: 0,
    current_price: 0
  },
  {
    id: '4',
    emoji: '🐶',
    name: 'DogeBean',
    ticker: 'DBN',
    price: 300,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '5',
    emoji: '🧋',
    name: 'BobaCoin',
    ticker: 'BBC',
    price: 1300,
    change: 0,
    direction: 'same',
    category: 'Stable',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '6',
    emoji: '😺',
    name: 'NyanCash',
    ticker: 'NYC',
    price: 5400,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '7',
    emoji: '🦄',
    name: 'UniYen',
    ticker: 'UYN',
    price: 2000,
    change: 0,
    direction: 'same',
    category: 'Utility',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '8',
    emoji: '🥩',
    name: 'StakeToken',
    ticker: 'STK',
    price: 420,
    change: 0,
    direction: 'same',
    category: 'Utility',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '9',
    emoji: '🧠',
    name: 'MindCoin',
    ticker: 'MND',
    price: 1111,
    change: 0,
    direction: 'same',
    category: 'Meta',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '10',
    emoji: '🧻',
    name: 'ToiletPaper',
    ticker: 'TPT',
    price: 69,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '11',
    emoji: '👻',
    name: 'BooBux',
    ticker: 'BOO',
    price: 777,
    change: 0,
    direction: 'same',
    category: 'Meta',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '12',
    emoji: '🍕',
    name: 'PizzaFi',
    ticker: 'PZF',
    price: 999,
    change: 0,
    direction: 'same',
    category: 'Utility',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '13',
    emoji: '🥷',
    name: 'NinjaSwap',
    ticker: 'NJS',
    price: 880,
    change: 0,
    direction: 'same',
    category: 'DEX',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '14',
    emoji: '🛸',
    name: 'AlienFi',
    ticker: 'AFI',
    price: 421,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 100000,
    current_price: 0
  },
  {
    id: '15',
    emoji: '🎮',
    name: 'PlayVerse',
    ticker: 'PLV',
    price: 350,
    change: 0,
    direction: 'same',
    category: 'GameFi',
    total_volume: 0,
    current_price: 0
  },
  {
    id: '16',
    emoji: '🌿',
    name: 'MossChain',
    ticker: 'MOSS',
    price: 18.5,
    change: 0,
    direction: 'same',
    category: 'Layer1',
    total_volume: 75000,
    current_price: 18.5
  },
  {
    id: '17',
    emoji: '🍯',
    name: 'HoneyDrop',
    ticker: 'HNY',
    price: 2.4,
    change: 0,
    direction: 'same',
    category: 'Stable',
    total_volume: 68000,
    current_price: 2.4
  },
  {
    id: '18',
    emoji: '🌰',
    name: 'AcornAI',
    ticker: 'ACAI',
    price: 34.2,
    change: 0,
    direction: 'same',
    category: 'Meta',
    total_volume: 92000,
    current_price: 34.2
  },
  {
    id: '19',
    emoji: '🏮',
    name: 'LanternPay',
    ticker: 'LAMP',
    price: 8.75,
    change: 0,
    direction: 'same',
    category: 'Utility',
    total_volume: 54000,
    current_price: 8.75
  },
  {
    id: '20',
    emoji: '🫧',
    name: 'PuddleSwap',
    ticker: 'PUDL',
    price: 5.6,
    change: 0,
    direction: 'same',
    category: 'DEX',
    total_volume: 63000,
    current_price: 5.6
  },
  {
    id: '21',
    emoji: '☁️',
    name: 'CloudHop',
    ticker: 'HOP',
    price: 12.35,
    change: 0,
    direction: 'same',
    category: 'GameFi',
    total_volume: 71000,
    current_price: 12.35
  },
  {
    id: '22',
    emoji: '🪨',
    name: 'PebbleCoin',
    ticker: 'PEBB',
    price: 0.84,
    change: 0,
    direction: 'same',
    category: 'Meme',
    total_volume: 48000,
    current_price: 0.84
  },
  {
    id: '23',
    emoji: '☀️',
    name: 'Sunbeam',
    ticker: 'SUN',
    price: 16.8,
    change: 0,
    direction: 'same',
    category: 'Utility',
    total_volume: 81000,
    current_price: 16.8
  },
  {
    id: '24',
    emoji: '🪴',
    name: 'CozyVerse',
    ticker: 'COZY',
    price: 7.25,
    change: 0,
    direction: 'same',
    category: 'GameFi',
    total_volume: 59000,
    current_price: 7.25
  },
  {
    id: '25',
    emoji: '🍁',
    name: 'MapleChain',
    ticker: 'MAPL',
    price: 22.1,
    change: 0,
    direction: 'same',
    category: 'Layer1',
    total_volume: 86000,
    current_price: 22.1
  },
];

interface MarketPriceState {
  prices: MarketItem[];
}

const useMarketPriceStore = create<MarketPriceState>(() => ({ prices: defaultPrices }));
const COINGECKO_URL =
  'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,dogecoin,tether,uniswap,solana,binancecoin,wrapped-bitcoin,chainlink,polkadot,shiba-inu,tron,avalanche-2';
const COIN_GECKO_IDS: Record<string, string> = {
  CrypTofu: 'wrapped-bitcoin',
  SoyETH: 'ethereum',
  BitRice: 'bitcoin',
  DogeBean: 'shiba-inu',
  BobaCoin: 'tether',
  NyanCash: 'solana',
  UniYen: 'uniswap',
  StakeToken: 'chainlink',
  MindCoin: 'binancecoin',
  ToiletPaper: 'tron',
  BooBux: 'avalanche-2',
  PizzaFi: 'polkadot',
  NinjaSwap: 'uniswap',
  AlienFi: 'dogecoin',
  PlayVerse: 'ethereum',
};

interface CoinGeckoMarketData {
  id: string;
  current_price: number;
  high_24h: number;
  low_24h: number;
  total_volume: number;
  price_change_percentage_24h: number;
}

let feedUsers = 0;
let feedGeneration = 0;
let simulationInterval: ReturnType<typeof setInterval> | null = null;
let apiInterval: ReturnType<typeof setInterval> | null = null;

function persistPrices(prices: MarketItem[]): void {
  void AsyncStorage.setItem('market_prices', JSON.stringify(prices)).catch((error) => {
    console.error('Error saving market prices:', error);
  });
}

function updateSharedPrices(prices: MarketItem[]): void {
  useMarketPriceStore.setState({ prices });
  persistPrices(prices);
}

function directionFor(change: number): MarketItem['direction'] {
  return change > 0 ? 'up' : change < 0 ? 'down' : 'same';
}

function simulateMarketTick(getActiveImpacts: () => Record<string, number>): void {
  const impacts = getActiveImpacts();
  const previous = useMarketPriceStore.getState().prices;
  const updated = previous.map((item) => {
    const newsImpact = Math.max(-40, Math.min(40, impacts[item.name] ?? 0));
    const noise = updatePrice(item);
    const newsMultiplier = Math.max(
      0.25,
      Math.min(4, (item.newsMultiplier ?? 1) * (1 + newsImpact / 100)),
    );
    const impactedPrice = Math.max(0.01, item.price * (1 + newsImpact / 100));
    const newPrice = Math.max(0.01, impactedPrice * (1 + noise.change / 100));
    const change = item.price > 0 ? ((newPrice / item.price) - 1) * 100 : 0;

    return {
      ...noise,
      price: parseFloat(newPrice.toFixed(2)),
      current_price: parseFloat(newPrice.toFixed(2)),
      change: parseFloat(change.toFixed(2)),
      direction: directionFor(change),
      newsMultiplier,
    };
  });
  updateSharedPrices(updated);
}

async function loadSavedPrices(generation: number): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem('market_prices');
    if (generation !== feedGeneration || feedUsers === 0 || !stored) return;
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error('Saved market prices are not a list.');

    const savedById = new Map(parsed.map((item: MarketItem) => [item.id, item]));
    const merged = defaultPrices.map((item) => ({
      ...item,
      ...savedById.get(item.id),
      newsMultiplier: savedById.get(item.id)?.newsMultiplier ?? 1,
    }));
    updateSharedPrices(merged);
  } catch (error) {
    console.error('Error loading saved market prices:', error);
  }
}

async function fetchMarketData(generation: number): Promise<void> {
  try {
    const response = await fetch(COINGECKO_URL);
    if (!response.ok) throw new Error(`CoinGecko returned HTTP ${response.status}.`);
    const data: CoinGeckoMarketData[] = await response.json();
    if (!Array.isArray(data)) throw new Error('CoinGecko returned an invalid market data list.');
    if (generation !== feedGeneration || feedUsers === 0) return;

    const priceMap = new Map(data.map((item) => [item.id, item]));
    const currentPrices = useMarketPriceStore.getState().prices;
    const updated = currentPrices.map((item) => {
      const source = priceMap.get(COIN_GECKO_IDS[item.name]);
      if (!source || !Number.isFinite(source.current_price)) return item;

      const multiplier = item.newsMultiplier ?? 1;
      const adjustedPrice = source.current_price * multiplier;
      const dailyChange = ((1 + source.price_change_percentage_24h / 100) * multiplier - 1) * 100;
      return {
        ...item,
        price: parseFloat(adjustedPrice.toFixed(2)),
        current_price: parseFloat(adjustedPrice.toFixed(2)),
        change: parseFloat(dailyChange.toFixed(2)),
        direction: directionFor(dailyChange),
        high24h: source.high_24h * multiplier,
        low24h: source.low_24h * multiplier,
        total_volume: source.total_volume,
        volume24h: source.total_volume,
        priceChangePercentage24h: parseFloat(dailyChange.toFixed(2)),
      };
    });
    updateSharedPrices(updated);
  } catch (error) {
    console.warn('Failed to fetch CoinGecko data, continuing with simulated market prices:', error);
  }
}

function startMarketFeed(getActiveImpacts: () => Record<string, number>): () => void {
  feedUsers += 1;
  if (feedUsers === 1) {
    const generation = ++feedGeneration;
    void loadSavedPrices(generation).then(() => {
      if (generation !== feedGeneration || feedUsers === 0) return;
      simulationInterval = setInterval(() => simulateMarketTick(getActiveImpacts), 3000);
      apiInterval = setInterval(() => void fetchMarketData(generation), 60_000);
      void fetchMarketData(generation);
    });
  }

  return () => {
    feedUsers = Math.max(0, feedUsers - 1);
    if (feedUsers === 0) {
      feedGeneration += 1;
      if (simulationInterval) clearInterval(simulationInterval);
      if (apiInterval) clearInterval(apiInterval);
      simulationInterval = null;
      apiInterval = null;
    }
  };
}

export function useMarketPrices() {
  const prices = useMarketPriceStore((state) => state.prices);
  const { getActiveImpacts } = useMarketNews();

  useEffect(() => startMarketFeed(getActiveImpacts), [getActiveImpacts]);

  return prices;
}

export function getMarketItemByName(prices: MarketItem[], name: string): MarketItem | 100000 {
  const found = prices.find(item => item.name === name);
  return found !== undefined ? found : 100000;
}