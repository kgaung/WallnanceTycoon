import { create } from 'zustand';
import type { InvestorPalette } from '@/src/components/market/PixelInvestorCharacter';

export interface MarketInvestor {
  id: string;
  name: string;
  style: string;
  palette: InvestorPalette;
}

export const MARKET_INVESTORS: MarketInvestor[] = [
  { id: 'mina', name: 'Mina', style: 'Careful investor', palette: { hair: '#49342B', skin: '#E9B993', outfit: '#3E8969', accent: '#EEC15A', shoes: '#49342B' } },
  { id: 'theo', name: 'Theo', style: 'Trend watcher', palette: { hair: '#302C42', skin: '#D49A78', outfit: '#7567B5', accent: '#E9C5F3', shoes: '#333044' } },
  { id: 'aye', name: 'Aye', style: 'Long-term thinker', palette: { hair: '#242222', skin: '#E2AA83', outfit: '#C27A46', accent: '#F1D17A', shoes: '#43352C' } },
  { id: 'kai', name: 'Kai', style: 'Momentum follower', palette: { hair: '#513A2F', skin: '#F0C7A5', outfit: '#3D7891', accent: '#E8C25C', shoes: '#354351' } },
  { id: 'nora', name: 'Nora', style: 'Value seeker', palette: { hair: '#332B2B', skin: '#C98763', outfit: '#A84F63', accent: '#F1D17A', shoes: '#43352C' } },
  { id: 'leo', name: 'Leo', style: 'Patient planner', palette: { hair: '#6B4B36', skin: '#E5B48E', outfit: '#50794D', accent: '#E9C5F3', shoes: '#49342B' } },
];

export interface InvestorOrderActivity {
  investor: MarketInvestor;
  side: 'buy' | 'sell';
  asset: { name: string; emoji: string };
  amount: number;
  impactPercent: number;
  timestamp: number;
}

interface InvestorActivityState {
  latestOrder: InvestorOrderActivity | null;
  publishOrder: (order: InvestorOrderActivity) => void;
}

export const useInvestorActivityStore = create<InvestorActivityState>((set) => ({
  latestOrder: null,
  publishOrder: (latestOrder) => set({ latestOrder }),
}));

export function useInvestorActivity(): InvestorOrderActivity | null {
  return useInvestorActivityStore((state) => state.latestOrder);
}
