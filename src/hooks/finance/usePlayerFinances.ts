import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@/utils/playerStorage';
import { create } from 'zustand';
import { useMarketPrices, getMarketItemByName } from '../market/useMarketPrices';
import { useCompanyShares } from '../useCompanyShares';
import { useGameEvents } from '../useGameEvents';
import { useAchievements } from '../useAchievements';
import { Transaction, PlayerStats } from '@/src/types/game';
import { recordDailyChallengeProgress } from '@/src/hooks/useLearningSystem';
import { SHOP_OWNED_STORAGE_KEY } from '@/src/constants/cosmeticShop';
import {
  useLearningStore,
  addLearningPoints,
  exchangePointsForWLC,
  hydrateLearningPoints,
  POINTS_TO_WLC_RATE,
} from '@/src/hooks/Learningstore';

// ── Storage Keys ──────────────────────────────────────────────────────────────
const BALANCE_KEY       = '@wallnance_balance';
const PORTFOLIO_KEY     = '@wallnance_portfolio';
const LAST_UPDATE_KEY   = '@wallnance_last_update';
const PLAYER_STATS_KEY  = '@wallnance_player_stats';
const TRANSACTIONS_KEY  = '@wallnance_transactions';
const WLC_BALANCE_KEY   = '@wallnance_wlc_balance';
const APPLIED_CURRENCY_REWARDS_KEY = '@wallnance_applied_currency_rewards';

// ── Types ─────────────────────────────────────────────────────────────────────
interface PortfolioEntry {
  quantity: number;
  avgPrice: number;
}

interface Portfolio {
  [key: string]: PortfolioEntry;
}

interface FinanceStore {
  balance: number;
  portfolio: Portfolio;
  lastUpdate: Date | null;
  playerStats: PlayerStats;
  wlcBalance: number;
  setBalance: (balance: number) => void;
  setPortfolio: (portfolio: Portfolio) => void;
  setLastUpdate: (date: Date) => void;
  setPlayerStats: (stats: PlayerStats) => void;
  setWlcBalance: (wlc: number) => void;
}

// ── Default State ─────────────────────────────────────────────────────────────
const DEFAULT_STATS: PlayerStats = {
  totalTrades: 0,
  profitableTrades: 0,
  totalProfit: 0,
  biggestWin: 0,
  biggestLoss: 0,
  joinDate: new Date(),
  transactions: [],
};

// ── Zustand Store ─────────────────────────────────────────────────────────────
const useFinanceStore = create<FinanceStore>((set) => ({
  balance: 1000000,
  portfolio: {},
  lastUpdate: null,
  playerStats: DEFAULT_STATS,
  wlcBalance: 0,
  setBalance:     (balance)   => set({ balance }),
  setPortfolio:   (portfolio) => set({ portfolio }),
  setLastUpdate:  (date)      => set({ lastUpdate: date }),
  setPlayerStats: (stats)     => set({ playerStats: stats }),
  setWlcBalance:  (wlc)       => set({ wlcBalance: wlc }),
}));

let wlcSpendQueue: Promise<void> = Promise.resolve();

// ── Helper ────────────────────────────────────────────────────────────────────
const generateTxId = () =>
  `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ── Hook ──────────────────────────────────────────────────────────────────────
export function usePlayerFinances() {
  const {
    balance,
    portfolio,
    lastUpdate,
    playerStats,
    wlcBalance,
    setBalance,
    setPortfolio,
    setLastUpdate,
    setPlayerStats,
    setWlcBalance,
  } = useFinanceStore();

  const [isLoading, setIsLoading] = useState(true);

  const prices = useMarketPrices();
  const companyShares = useCompanyShares();
  const {
    getEventMultiplier,
    getTradingFeeDiscount,
    getBonusRewardMultiplier,
  } = useGameEvents();
  const { checkAchievement } = useAchievements();

  const getCurrentAssetPrice = useCallback(
    (name: string, fallback: number): number => {
      const marketItem = getMarketItemByName(prices, name);
      return marketItem?.price ?? companyShares.find((share) => share.name === name)?.price ?? fallback;
    },
    [companyShares, prices]
  );

  // Read totalPoints directly from Zustand learning store (no hook call needed)
  const totalPoints = useLearningStore((s) => s.totalPoints);

  // ── Load on mount ───────────────────────────────────────────────────────────
  useEffect(() => {
    loadFinances();
  }, []);

  const loadFinances = async () => {
    try {
      const [balanceStr, portfolioStr, lastUpdateStr, statsStr, txStr, wlcStr] =
        await Promise.all([
          AsyncStorage.getItem(BALANCE_KEY),
          AsyncStorage.getItem(PORTFOLIO_KEY),
          AsyncStorage.getItem(LAST_UPDATE_KEY),
          AsyncStorage.getItem(PLAYER_STATS_KEY),
          AsyncStorage.getItem(TRANSACTIONS_KEY),
          AsyncStorage.getItem(WLC_BALANCE_KEY),
        ]);

      if (balanceStr)    setBalance(parseFloat(balanceStr));
      if (portfolioStr)  setPortfolio(JSON.parse(portfolioStr));
      if (lastUpdateStr) setLastUpdate(new Date(lastUpdateStr));
      if (wlcStr)        setWlcBalance(parseFloat(wlcStr));

      const savedStats: Partial<PlayerStats> = statsStr ? JSON.parse(statsStr) : {};
      const savedTx: Transaction[] = txStr ? JSON.parse(txStr) : [];

      setPlayerStats({
        ...DEFAULT_STATS,
        ...savedStats,
        joinDate: savedStats.joinDate ? new Date(savedStats.joinDate) : new Date(),
        transactions: savedTx,
      });
    } catch (error) {
      console.error('Error loading finances:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Save helper ─────────────────────────────────────────────────────────────
  const saveFinances = async (
    newBalance: number,
    newPortfolio?: Portfolio,
    newStats?: PlayerStats,
    newWlc?: number
  ) => {
    try {
      const now = new Date();
      const updates: Promise<void>[] = [
        AsyncStorage.setItem(BALANCE_KEY, newBalance.toString()),
        AsyncStorage.setItem(LAST_UPDATE_KEY, now.toISOString()),
      ];

      setBalance(newBalance);
      setLastUpdate(now);

      if (newPortfolio) {
        updates.push(AsyncStorage.setItem(PORTFOLIO_KEY, JSON.stringify(newPortfolio)));
        setPortfolio(newPortfolio);
      }

      if (newStats) {
        const { transactions, ...statsWithoutTx } = newStats;
        updates.push(AsyncStorage.setItem(PLAYER_STATS_KEY, JSON.stringify(statsWithoutTx)));
        updates.push(AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions)));
        setPlayerStats(newStats);
      }

      if (newWlc !== undefined) {
        updates.push(AsyncStorage.setItem(WLC_BALANCE_KEY, newWlc.toString()));
        setWlcBalance(newWlc);
      }

      await Promise.all(updates);
    } catch (error) {
      console.error('Error saving finances:', error);
      throw error;
    }
  };

  // ── redeemPointsForWLC ──────────────────────────────────────────────────────
  const redeemPointsForWLC = useCallback(
    async (
      points: number
    ): Promise<{ success: boolean; wlcEarned: number; message: string }> => {
      await hydrateLearningPoints();

      if (points < POINTS_TO_WLC_RATE) {
        return {
          success: false,
          wlcEarned: 0,
          message: `Minimum ${POINTS_TO_WLC_RATE} points required to exchange.`,
        };
      }

      const currentPoints = useLearningStore.getState().totalPoints;
      if (points > currentPoints) {
        return { success: false, wlcEarned: 0, message: 'Not enough learning points.' };
      }

      // exchangePointsForWLC deducts the points from LearningStore internally
      const earned = await exchangePointsForWLC(points);
      if (!earned || earned <= 0) {
        return { success: false, wlcEarned: 0, message: 'Exchange failed.' };
      }

      const newWlc = useFinanceStore.getState().wlcBalance + earned;
      try {
        await AsyncStorage.setItem(WLC_BALANCE_KEY, newWlc.toString());
      } catch (error) {
        try {
          await addLearningPoints(earned * POINTS_TO_WLC_RATE);
        } catch (rollbackError) {
          console.error('Failed to restore points after WLC exchange error:', rollbackError);
        }
        throw error;
      }

      setWlcBalance(newWlc);

      return {
        success: true,
        wlcEarned: earned,
        message: `+${earned} WLC added to your wallet! 🪙`,
      };
    },
    [wlcBalance, balance]
  );

  // ── updateBalance ───────────────────────────────────────────────────────────
  const updateBalance = useCallback(
    async (amount: number) => {
      const newBalance = balance + amount;
      if (newBalance < 0) throw new Error('Insufficient funds');
      await saveFinances(newBalance);
      return newBalance;
    },
    [balance]
  );

  const creditRewardCurrencies = async (
    coins: number,
    wlc: number,
    idempotencyKey?: string
  ) => {
    if (
      !Number.isSafeInteger(coins) ||
      !Number.isSafeInteger(wlc) ||
      coins < 0 ||
      wlc < 0
    ) {
      throw new Error('Reward currency amounts must be non-negative whole numbers.');
    }

    let appliedRewardIds: string[] = [];
    if (idempotencyKey) {
      const storedRewardIds = await AsyncStorage.getItem(APPLIED_CURRENCY_REWARDS_KEY);
      if (storedRewardIds) {
        const parsedIds: unknown = JSON.parse(storedRewardIds);
        if (!Array.isArray(parsedIds) || parsedIds.some((id) => typeof id !== 'string')) {
          throw new Error('Saved reward credit history is invalid.');
        }
        appliedRewardIds = parsedIds;
      }

      if (appliedRewardIds.includes(idempotencyKey)) return;
    }

    const currentFinance = useFinanceStore.getState();
    const newBalance = currentFinance.balance + coins;
    const newWlc = currentFinance.wlcBalance + wlc;
    const now = new Date();
    const updates: [string, string][] = [
      [BALANCE_KEY, newBalance.toString()],
      [WLC_BALANCE_KEY, newWlc.toString()],
      [LAST_UPDATE_KEY, now.toISOString()],
    ];

    if (idempotencyKey) {
      updates.push([
        APPLIED_CURRENCY_REWARDS_KEY,
        JSON.stringify([...appliedRewardIds, idempotencyKey].slice(-500)),
      ]);
    }

    await AsyncStorage.multiSet(updates);

    setBalance(newBalance);
    setWlcBalance(newWlc);
    setLastUpdate(now);
  };

  const purchaseCosmetic = (cosmeticId: string, amount: number): Promise<string[]> => {
    const purchase = async () => {
      if (!cosmeticId || !Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error('Invalid cosmetic purchase.');
      }
      const currentWlc = useFinanceStore.getState().wlcBalance;
      if (currentWlc < amount) throw new Error('Not enough WLC for this item.');

      const serializedOwned = await AsyncStorage.getItem(SHOP_OWNED_STORAGE_KEY);
      const parsed: unknown = serializedOwned ? JSON.parse(serializedOwned) : [];
      if (!Array.isArray(parsed) || parsed.some((id) => typeof id !== 'string')) {
        throw new Error('Saved cosmetic collection is invalid.');
      }
      const owned = parsed as string[];
      if (owned.includes(cosmeticId)) throw new Error('You already own this item.');

      const nextWlc = currentWlc - amount;
      const nextOwned = [...owned, cosmeticId];
      await AsyncStorage.multiSet([
        [WLC_BALANCE_KEY, nextWlc.toString()],
        [SHOP_OWNED_STORAGE_KEY, JSON.stringify(nextOwned)],
      ]);
      useFinanceStore.getState().setWlcBalance(nextWlc);
      return nextOwned;
    };

    const operation = wlcSpendQueue.then(purchase, purchase);
    wlcSpendQueue = operation.then(() => undefined, () => undefined);
    return operation;
  };

  // ── buyCoin ─────────────────────────────────────────────────────────────────
  const buyCoin = async (coinName: string, quantity: number, price: number) => {
    const eventMultiplier = getEventMultiplier(coinName);
    const adjustedPrice   = price * eventMultiplier;
    const feeDiscount     = getTradingFeeDiscount();
    const feeRate         = 0.001 * (1 - feeDiscount);
    const fee             = quantity * adjustedPrice * feeRate;
    const totalCost       = quantity * adjustedPrice + fee;

    if (totalCost > balance) throw new Error('Insufficient funds');

    const existing         = portfolio[coinName] || { quantity: 0, avgPrice: 0 };
    const newTotalQuantity = existing.quantity + quantity;
    const newAvgPrice      =
      (existing.quantity * existing.avgPrice + quantity * adjustedPrice) /
      newTotalQuantity;

    const newBalance: number   = balance - totalCost;
    const newPortfolio: Portfolio = {
      ...portfolio,
      [coinName]: { quantity: newTotalQuantity, avgPrice: newAvgPrice },
    };

    const tx: Transaction = {
      id: generateTxId(),
      timestamp: new Date().toISOString(),
      type: 'buy',
      coinName,
      quantity,
      pricePerUnit: adjustedPrice,
      totalValue: quantity * adjustedPrice,
      fee,
      balanceAfter: newBalance,
    };

    const newStats: PlayerStats = {
      ...playerStats,
      totalTrades: playerStats.totalTrades + 1,
      transactions: [tx, ...playerStats.transactions].slice(0, 500),
    };

    await saveFinances(newBalance, newPortfolio, newStats);
    await checkAchievement('trade', newStats.totalTrades);
    try {
      await recordDailyChallengeProgress(
        'trade_volume',
        (coins, idempotencyKey) => creditRewardCurrencies(coins, 0, idempotencyKey),
        getBonusRewardMultiplier()
      );
    } catch (error) {
      console.error('Could not update the daily trade challenge:', error);
    }

    const portfolioValue = Object.entries(newPortfolio).reduce(
      (total, [name, entry]) => {
        return total + entry.quantity * getCurrentAssetPrice(name, entry.avgPrice);
      },
      0
    );

    await checkAchievement('portfolio', portfolioValue + newBalance);
  };

  // ── sellCoin ────────────────────────────────────────────────────────────────
  const sellCoin = async (coinName: string, quantity: number, price: number) => {
    const existing = portfolio[coinName];
    if (!existing || quantity > existing.quantity)
      throw new Error('Insufficient coins');

    const eventMultiplier = getEventMultiplier(coinName);
    const adjustedPrice   = price * eventMultiplier;
    const feeDiscount     = getTradingFeeDiscount();
    const feeRate         = 0.001 * (1 - feeDiscount);
    const fee             = quantity * adjustedPrice * feeRate;
    const totalEarnings   = quantity * adjustedPrice - fee;

    const newBalance: number      = balance + totalEarnings;
    const newPortfolio: Portfolio = { ...portfolio };
    const newQuantity             = existing.quantity - quantity;

    if (newQuantity === 0) {
      delete newPortfolio[coinName];
    } else {
      newPortfolio[coinName] = { quantity: newQuantity, avgPrice: existing.avgPrice };
    }

    const costBasis  = quantity * existing.avgPrice;
    const profitLoss = totalEarnings - costBasis;
    const isProfitable = profitLoss > 0;

    const tx: Transaction = {
      id: generateTxId(),
      timestamp: new Date().toISOString(),
      type: 'sell',
      coinName,
      quantity,
      pricePerUnit: adjustedPrice,
      totalValue: quantity * adjustedPrice,
      fee,
      profitLoss,
      balanceAfter: newBalance,
    };

    const newStats: PlayerStats = {
      ...playerStats,
      totalTrades: playerStats.totalTrades + 1,
      profitableTrades: isProfitable
        ? playerStats.profitableTrades + 1
        : playerStats.profitableTrades,
      totalProfit: playerStats.totalProfit + profitLoss,
      biggestWin:
        isProfitable && profitLoss > playerStats.biggestWin
          ? profitLoss
          : playerStats.biggestWin,
      biggestLoss:
        !isProfitable && Math.abs(profitLoss) > Math.abs(playerStats.biggestLoss)
          ? profitLoss
          : playerStats.biggestLoss,
      transactions: [tx, ...playerStats.transactions].slice(0, 500),
    };

    await saveFinances(newBalance, newPortfolio, newStats);
    try {
      await recordDailyChallengeProgress(
        'trade_volume',
        (coins, idempotencyKey) => creditRewardCurrencies(coins, 0, idempotencyKey),
        getBonusRewardMultiplier()
      );
      if (isProfitable) {
        await recordDailyChallengeProgress(
          'profit_target',
          (coins, idempotencyKey) => creditRewardCurrencies(coins, 0, idempotencyKey),
          getBonusRewardMultiplier()
        );
      }
    } catch (error) {
      console.error('Could not update daily trading challenges:', error);
    }

    if (isProfitable) {
      await checkAchievement('profit', newStats.totalProfit);
    }
    await checkAchievement('trade', newStats.totalTrades);
  };

  // ── buyFromMarket ───────────────────────────────────────────────────────────
  const buyFromMarket = async (name: string, quantity: number) => {
    const marketItem = getMarketItemByName(prices, name);
    const stock = companyShares.find((share) => share.name === name);
    const price = marketItem?.price ?? stock?.price;
    if (price === undefined) {
      throw new Error(`Asset "${name}" not found in market`);
    }
    await buyCoin(name, quantity, price);
  };

  // ── getEquityValue ──────────────────────────────────────────────────────────
  const getEquityValue = useCallback((): number => {
    return Object.entries(portfolio).reduce((total, [name, entry]) => {
      return total + entry.quantity * getCurrentAssetPrice(name, entry.avgPrice);
    }, 0);
  }, [getCurrentAssetPrice, portfolio]);

  // ── getRecentTransactions ───────────────────────────────────────────────────
  const getRecentTransactions = (days: number = 7): Transaction[] => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return playerStats.transactions.filter(
      (tx) => new Date(tx.timestamp) >= cutoff
    );
  };

  // ── getDailyPnL ─────────────────────────────────────────────────────────────
  const getDailyPnL = (days: number = 7): { date: string; pnl: number }[] => {
    const result: Record<string, number> = {};
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    playerStats.transactions
      .filter((tx) => tx.type === 'sell' && new Date(tx.timestamp) >= cutoff)
      .forEach((tx) => {
        const date = tx.timestamp.slice(0, 10);
        result[date] = (result[date] || 0) + (tx.profitLoss ?? 0);
      });

    return Object.entries(result)
      .map(([date, pnl]) => ({ date, pnl }))
      .sort((a, b) => a.date.localeCompare(b.date));
  };

  // ── Return ──────────────────────────────────────────────────────────────────
  return {
    balance,
    portfolio,
    lastUpdate,
    playerStats,
    wlcBalance,
    totalPoints,
    isLoading,
    updateBalance,
    buyCoin,
    sellCoin,
    buyFromMarket,
    redeemPointsForWLC,
    creditRewardCurrencies,
    purchaseCosmetic,
    getEquityValue,
    getRecentTransactions,
    getDailyPnL,
  };
}
