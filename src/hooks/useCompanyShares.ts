import { useEffect } from 'react';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { recordMarketPriceHistory } from './market/priceHistory';

interface Share {
  current_price: number;
  category: string;
  id: string | number | null;
  emoji: string;
  name: string;
  ticker: string;
  price: number;
  change: number;
  direction: 'up' | 'down' | 'same';
  high24h?: number;
  low24h?: number;
  priceChangePercentage24h?: number;
}

const fictionalShares: Share[] = [
  {
    id: '1', name: 'Pokie', emoji: '🎮', price: 120, change: 0,
    ticker: 'PK',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '2', name: 'Nykee', emoji: '👟', price: 85, change: 0,
    ticker: 'NKEE',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '3', name: 'iPomme', emoji: '🍏', price: 230, change: 0,
    ticker: 'IPO',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '4', name: 'FaceLook', emoji: '📘', price: 150, change: 0,
    ticker: 'LETA',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '5', name: 'Amazoom', emoji: '📦', price: 310, change: 0,
    ticker: 'AMAZ',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },

  // 🔥 New entries
  {
    id: '6', name: 'Snapture', emoji: '📸', price: 97, change: 0,
    ticker: 'SNP',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '7', name: 'Netflux', emoji: '📺', price: 180, change: 0,
    ticker: 'NFX',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '8', name: 'Googol', emoji: '🔍', price: 450, change: 0,
    ticker: 'GGL',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '9', name: 'MuskX', emoji: '🚀', price: 600, change: 0,
    ticker: 'MX',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '10', name: 'Borebucks', emoji: '☕️', price: 65, change: 0,
    ticker: 'BBK',
    priceChangePercentage24h: 0,
    low24h: undefined,
    high24h: undefined,
    current_price: 0,
    category: '',
    direction: 'up'
  },
  {
    id: '11', name: 'CozyByte', emoji: '🧸', price: 142, change: 0,
    ticker: 'CZBY',
    priceChangePercentage24h: 0,
    current_price: 142,
    category: 'Technology',
    direction: 'same'
  },
  {
    id: '12', name: 'Acorn Foods', emoji: '🌰', price: 58, change: 0,
    ticker: 'ACRN',
    priceChangePercentage24h: 0,
    current_price: 58,
    category: 'Consumer',
    direction: 'same'
  },
  {
    id: '13', name: 'Hearth Energy', emoji: '🔥', price: 91, change: 0,
    ticker: 'HRTH',
    priceChangePercentage24h: 0,
    current_price: 91,
    category: 'Energy',
    direction: 'same'
  },
  {
    id: '14', name: 'Moss & Oak', emoji: '🌳', price: 74, change: 0,
    ticker: 'MOAK',
    priceChangePercentage24h: 0,
    current_price: 74,
    category: 'Green',
    direction: 'same'
  },
  {
    id: '15', name: 'Puddle Games', emoji: '🫧', price: 116, change: 0,
    ticker: 'PDLG',
    priceChangePercentage24h: 0,
    current_price: 116,
    category: 'Gaming',
    direction: 'same'
  },
  {
    id: '16', name: 'Moonlit Media', emoji: '🌙', price: 203, change: 0,
    ticker: 'MLIT',
    priceChangePercentage24h: 0,
    current_price: 203,
    category: 'Media',
    direction: 'same'
  },
  {
    id: '17', name: 'Honeycomb Bank', emoji: '🐝', price: 127, change: 0,
    ticker: 'HNYB',
    priceChangePercentage24h: 0,
    current_price: 127,
    category: 'Finance',
    direction: 'same'
  },
  {
    id: '18', name: 'Cloudberry Health', emoji: '🫐', price: 168, change: 0,
    ticker: 'CBRY',
    priceChangePercentage24h: 0,
    current_price: 168,
    category: 'Healthcare',
    direction: 'same'
  },
  {
    id: '19', name: 'TinkerWorks', emoji: '🛠️', price: 82, change: 0,
    ticker: 'TNKR',
    priceChangePercentage24h: 0,
    current_price: 82,
    category: 'Industry',
    direction: 'same'
  },
  {
    id: '20', name: 'Lantern Logistics', emoji: '🏮', price: 109, change: 0,
    ticker: 'LANT',
    priceChangePercentage24h: 0,
    current_price: 109,
    category: 'Transport',
    direction: 'same'
  },
];

const initialShares: Share[] = fictionalShares.map((share) => ({
  ...share,
  current_price: share.price,
  direction: 'same',
  high24h: share.price,
  low24h: share.price,
}));

interface CompanyShareState {
  shares: Share[];
  setShares: (shares: Share[]) => void;
}

const useCompanyShareStore = create<CompanyShareState>((set) => ({
  shares: initialShares,
  setShares: (shares) => set({ shares }),
}));

let stockFeedUsers = 0;
let stockFeedGeneration = 0;
let stockInterval: ReturnType<typeof setInterval> | null = null;
const STOCK_PRICES_STORAGE_KEY = '@wallnance_company_share_prices';

async function loadSavedSharePrices(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(STOCK_PRICES_STORAGE_KEY);
    if (!stored) return;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('Saved company share prices are not an object.');
    }

    const savedPrices = new Map(
      Object.entries(parsed).filter((entry): entry is [string, number] => (
        typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0
      )),
    );
    const currentShares = useCompanyShareStore.getState().shares;
    useCompanyShareStore.getState().setShares(currentShares.map((share) => {
      const price = savedPrices.get(String(share.id));
      return price === undefined
        ? share
        : { ...share, price, current_price: price, high24h: price, low24h: price };
    }));
  } catch (error) {
    console.error('Error loading saved company share prices:', error);
  }
}

function persistSharePrices(shares: Share[]): void {
  const prices = Object.fromEntries(shares.map(({ id, price }) => [String(id), price]));
  void AsyncStorage.setItem(STOCK_PRICES_STORAGE_KEY, JSON.stringify(prices)).catch((error) => {
    console.error('Error saving company share prices:', error);
  });
}

function startStockFeed(): () => void {
  stockFeedUsers += 1;

  if (stockFeedUsers === 1) {
    const generation = ++stockFeedGeneration;
    void loadSavedSharePrices().then(() => {
      if (generation !== stockFeedGeneration || stockFeedUsers === 0) return;
      const initialShares = useCompanyShareStore.getState().shares;
      recordMarketPriceHistory(
        'stock',
        initialShares.map(({ id, price }) => ({ id: id === null ? null : String(id), price })),
      );
      stockInterval = setInterval(() => {
        const currentShares = useCompanyShareStore.getState().shares;
        const updatedShares = currentShares.map((share) => {
          const change = Number(((Math.random() - 0.5) * 1.8).toFixed(2));
          const price = Math.max(0.01, Number((share.price * (1 + change / 100)).toFixed(2)));
          const direction: Share['direction'] =
            price > share.price ? 'up' : price < share.price ? 'down' : 'same';
          const actualChange = Number((((price / share.price) - 1) * 100).toFixed(2));

          return {
            ...share,
            price,
            current_price: price,
            change: actualChange,
            direction,
            high24h: Math.max(share.high24h ?? price, price),
            low24h: Math.min(share.low24h ?? price, price),
            priceChangePercentage24h: actualChange,
          };
        });

        useCompanyShareStore.getState().setShares(updatedShares);
        recordMarketPriceHistory(
          'stock',
          updatedShares.map(({ id, price }) => ({ id: id === null ? null : String(id), price })),
        );
        persistSharePrices(updatedShares);
      }, 10000);
    });
  }

  return () => {
    stockFeedUsers = Math.max(0, stockFeedUsers - 1);
    if (stockFeedUsers === 0) {
      stockFeedGeneration += 1;
      if (stockInterval) {
        clearInterval(stockInterval);
        stockInterval = null;
      }
    }
  };
}

export function useCompanyShares(): Share[] {
  const shares = useCompanyShareStore((state) => state.shares);
  useEffect(() => startStockFeed(), []);
  return shares;
}