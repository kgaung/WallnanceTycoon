import { useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addLearningPoints,
  POINTS_TO_COINS_RATE as POINT_TO_COIN_RATE,
  POINTS_TO_WLC_RATE as POINT_TO_WLC_RATE,
} from './Learningstore';

const REWARDS_STORAGE_KEY = '@wallnance_rewards_system';
const STREAK_KEY = '@wallnance_streak';

let dailyBonusInFlight: Promise<{
  claimed: boolean;
  points: number;
  streak: number;
  isNewRecord: boolean;
}> | null = null;

export interface RewardTransaction {
  id: string;
  type: 'lesson_complete' | 'quiz_pass' | 'achievement_unlock' | 'daily_bonus' | 'streak_bonus' | 'challenge_complete' | 'trading_bonus' | 'referral_bonus';
  amount: number;
  currency: 'points' | 'coins' | 'wlc' | 'trading_power';
  description: string;
  timestamp: Date;
  source: string;
  multiplier?: number;
  bonusType?: 'streak' | 'perfect_score' | 'first_time' | 'daily_double';
}

export interface PlayerRewards {
  totalPoints: number;
  totalWLC: number;
  lifetimeEarnings: number;
  currentStreak: number;
  maxStreak: number;
  lastClaimDate: string | null;
  transactions: RewardTransaction[];
  unclaimedRewards: {
    points: number;
    coins: number;
    wlc: number;
    tradingPower: number; // Special currency for premium features
  };
  premiumFeatures: {
    advancedCharts: boolean;
    prioritySupport: boolean;
    exclusiveContent: boolean;
    tradingSignals: boolean;
    portfolioAnalytics: boolean;
  };
  learningMilestones: {
    lessonsCompleted: number;
    perfectQuizzes: number;
    streakRecord: number;
    totalStudyTime: number; // in minutes
  };
}

const WLC_TO_TRADING_POWER_RATE = 10; // 1 WLC = 10 Trading Power

const getPremiumFeaturesForWlc = (wlc: number): PlayerRewards['premiumFeatures'] => ({
  advancedCharts: wlc >= 5,
  prioritySupport: wlc >= 100,
  exclusiveContent: wlc >= 10,
  tradingSignals: wlc >= 50,
  portfolioAnalytics: wlc >= 25,
});

export function useRewardsSystem() {
  const [rewards, setRewards] = useState<PlayerRewards>({
    totalPoints: 0,
    totalWLC: 0,
    lifetimeEarnings: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastClaimDate: null,
    transactions: [],
    unclaimedRewards: {
      points: 0,
      coins: 0,
      wlc: 0,
      tradingPower: 0,
    },
    premiumFeatures: {
      advancedCharts: false,
      prioritySupport: false,
      exclusiveContent: false,
      tradingSignals: false,
      portfolioAnalytics: false,
    },
    learningMilestones: {
      lessonsCompleted: 0,
      perfectQuizzes: 0,
      streakRecord: 0,
      totalStudyTime: 0,
    },
  });
  const rewardsRef = useRef(rewards);
  const isLoadedRef = useRef(false);
  const loadPromiseRef = useRef<Promise<PlayerRewards> | null>(null);

  useEffect(() => {
    loadRewards().catch((error) => {
      console.error('Error loading rewards:', error);
    });
  }, []);

  const loadRewards = async (force = false) => {
    if (!force && isLoadedRef.current) return rewardsRef.current;
    if (!force && loadPromiseRef.current) return loadPromiseRef.current;

    const pendingLoad = (async () => {
      const stored = await AsyncStorage.getItem(REWARDS_STORAGE_KEY);
      if (!stored) {
        isLoadedRef.current = true;
        return rewardsRef.current;
      }

      const data = JSON.parse(stored);
      const loadedRewards: PlayerRewards = {
        ...rewardsRef.current,
        ...data,
        transactions: Array.isArray(data.transactions)
          ? data.transactions.map((transaction: RewardTransaction) => ({
              ...transaction,
              timestamp: new Date(transaction.timestamp),
            }))
          : [],
        premiumFeatures: {
          ...rewardsRef.current.premiumFeatures,
          ...data.premiumFeatures,
        },
        learningMilestones: {
          ...rewardsRef.current.learningMilestones,
          ...data.learningMilestones,
        },
        unclaimedRewards: {
          ...rewardsRef.current.unclaimedRewards,
          ...data.unclaimedRewards,
        },
      };

      rewardsRef.current = loadedRewards;
      isLoadedRef.current = true;
      setRewards(loadedRewards);
      return loadedRewards;
    })();

    if (!force) loadPromiseRef.current = pendingLoad;
    try {
      return await pendingLoad;
    } finally {
      if (loadPromiseRef.current === pendingLoad) loadPromiseRef.current = null;
    }
  };

  const saveRewards = async (newRewards: PlayerRewards) => {
    try {
      await AsyncStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(newRewards));
      rewardsRef.current = newRewards;
      isLoadedRef.current = true;
      setRewards(newRewards);
    } catch (error) {
      console.error('Error saving rewards:', error);
      throw error;
    }
  };

  const addReward = async (
    type: RewardTransaction['type'],
    points: number,
    description: string,
    source: string,
    bonusMultiplier: number = 1,
    bonusType?: RewardTransaction['bonusType'],
    claimPoints: boolean = true
  ) => {
    const currentRewards = isLoadedRef.current ? rewardsRef.current : await loadRewards();
    const finalPoints = Math.floor(points * bonusMultiplier);
    const bonusCoins = Math.floor(finalPoints * POINT_TO_COIN_RATE);
    const bonusWLC = Math.floor(finalPoints / POINT_TO_WLC_RATE);
    const tradingPower = Math.floor(bonusWLC * WLC_TO_TRADING_POWER_RATE);
    
    const transaction: RewardTransaction = {
      id: Date.now().toString(),
      type,
      amount: finalPoints,
      currency: 'points',
      description,
      timestamp: new Date(),
      source,
      multiplier: bonusMultiplier,
      bonusType,
    };

    // Update learning milestones
    const updatedMilestones = { ...currentRewards.learningMilestones };
    if (type === 'lesson_complete') {
      updatedMilestones.lessonsCompleted += 1;
      updatedMilestones.totalStudyTime += Math.floor(points / 10); // Estimate study time
    }
    if (type === 'quiz_pass' && bonusType === 'perfect_score') {
      updatedMilestones.perfectQuizzes += 1;
    }

    const newRewards = {
      ...currentRewards,
      totalPoints: currentRewards.totalPoints + finalPoints,
      lifetimeEarnings: currentRewards.lifetimeEarnings + finalPoints,
      learningMilestones: updatedMilestones,
      unclaimedRewards: {
        points: currentRewards.unclaimedRewards.points + (claimPoints ? finalPoints : 0),
        coins: currentRewards.unclaimedRewards.coins + bonusCoins,
        wlc: currentRewards.unclaimedRewards.wlc + bonusWLC,
        tradingPower: currentRewards.unclaimedRewards.tradingPower + tradingPower,
      },
      transactions: [transaction, ...currentRewards.transactions].slice(0, 100),
    };

    await saveRewards(newRewards);
    return transaction;
  };

  const claimRewards = async (
    creditCurrencies?: (claim: PlayerRewards['unclaimedRewards']) => Promise<void>,
    currentWlcBalance?: number
  ) => {
    const currentRewards = isLoadedRef.current ? rewardsRef.current : await loadRewards();
    if (
      currentRewards.unclaimedRewards.points === 0 &&
      currentRewards.unclaimedRewards.coins === 0 &&
      currentRewards.unclaimedRewards.wlc === 0 &&
      currentRewards.unclaimedRewards.tradingPower === 0
    ) {
      return {
        points: 0,
        coins: 0,
        wlc: 0,
        tradingPower: 0,
        newFeatures: [],
        claimedCoins: 0, // Add this for the component to use
      };
    }

    const claimedRewards = { ...currentRewards.unclaimedRewards };
    const walletWlc = currentWlcBalance ?? currentRewards.totalWLC;
    const oldPremiumFeatures = getPremiumFeaturesForWlc(walletWlc);
    const newTotalWLC = walletWlc + claimedRewards.wlc;
    const updatedPremiumFeatures = getPremiumFeaturesForWlc(newTotalWLC);
    
    const newRewards = {
      ...currentRewards,
      totalWLC: newTotalWLC,
      premiumFeatures: updatedPremiumFeatures,
      unclaimedRewards: {
        points: 0,
        coins: 0,
        wlc: 0,
        tradingPower: 0,
      },
    };

    if (claimedRewards.points > 0) {
      await addLearningPoints(claimedRewards.points);
    }

    try {
      await creditCurrencies?.(claimedRewards);
      await saveRewards(newRewards);
    } catch (error) {
      if (claimedRewards.points > 0) {
        try {
          await addLearningPoints(-claimedRewards.points);
        } catch (rollbackError) {
          console.error('Failed to restore points after reward claim error:', rollbackError);
        }
      }
      throw error;
    }
    return {
      ...claimedRewards,
      newFeatures: getNewlyUnlockedFeatures(oldPremiumFeatures, updatedPremiumFeatures),
      claimedCoins: claimedRewards.coins, // Return the coins amount for the component to handle
    };
  };

  const getNewlyUnlockedFeatures = (oldFeatures: any, newFeatures: any) => {
    const newlyUnlocked = [];
    for (const [key, value] of Object.entries(newFeatures)) {
      if (value && !oldFeatures[key]) {
        newlyUnlocked.push(key);
      }
    }
    return newlyUnlocked;
  };

  const checkDailyBonus = async () => {
    if (dailyBonusInFlight) return dailyBonusInFlight;

    dailyBonusInFlight = (async () => {
      const currentRewards = await loadRewards();
      const today = new Date().toDateString();
      if (currentRewards.lastClaimDate === today) {
        return {
          claimed: false,
          points: 0,
          streak: currentRewards.currentStreak,
          isNewRecord: false,
        };
      }

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const newStreak = currentRewards.lastClaimDate === yesterday.toDateString()
        ? currentRewards.currentStreak + 1
        : 1;
      const points = 75 + Math.min(newStreak * 25, 500);
      const coins = points * POINT_TO_COIN_RATE;
      const wlc = Math.floor(points / POINT_TO_WLC_RATE);
      const tradingPower = wlc * WLC_TO_TRADING_POWER_RATE;
      const transaction: RewardTransaction = {
        id: `${Date.now()}-daily-${today}`,
        type: 'daily_bonus',
        amount: points,
        currency: 'points',
        description: `Daily login bonus - Day ${newStreak} streak`,
        timestamp: new Date(),
        source: 'Daily System',
        multiplier: 1,
        bonusType: 'daily_double',
      };
      const newRewards: PlayerRewards = {
        ...currentRewards,
        totalPoints: currentRewards.totalPoints + points,
        lifetimeEarnings: currentRewards.lifetimeEarnings + points,
        currentStreak: newStreak,
        maxStreak: Math.max(currentRewards.maxStreak, newStreak),
        lastClaimDate: today,
        learningMilestones: {
          ...currentRewards.learningMilestones,
          streakRecord: Math.max(currentRewards.learningMilestones.streakRecord, newStreak),
        },
        unclaimedRewards: {
          points: currentRewards.unclaimedRewards.points + points,
          coins: currentRewards.unclaimedRewards.coins + coins,
          wlc: currentRewards.unclaimedRewards.wlc + wlc,
          tradingPower: currentRewards.unclaimedRewards.tradingPower + tradingPower,
        },
        transactions: [transaction, ...currentRewards.transactions].slice(0, 100),
      };

      await AsyncStorage.multiSet([
        [REWARDS_STORAGE_KEY, JSON.stringify(newRewards)],
        [STREAK_KEY, newStreak.toString()],
      ]);
      rewardsRef.current = newRewards;
      isLoadedRef.current = true;
      setRewards(newRewards);

      return {
        claimed: true,
        points,
        streak: newStreak,
        isNewRecord: newStreak > currentRewards.maxStreak,
      };
    })();

    try {
      return await dailyBonusInFlight;
    } finally {
      dailyBonusInFlight = null;
    }
  };

  const getRewardMultiplier = () => {
    // Enhanced streak bonus multiplier
    if (rewards.currentStreak >= 30) return 3.0; // Monthly streak
    if (rewards.currentStreak >= 14) return 2.5; // Two week streak
    if (rewards.currentStreak >= 7) return 2.0;  // Weekly streak
    if (rewards.currentStreak >= 3) return 1.5;  // Short streak
    return 1.0;
  };

  const getPlayerLevel = () => {
    const baseXP = 1500; // Increased XP requirement
    const level = Math.floor(rewards.totalPoints / baseXP) + 1;
    const currentLevelPoints = rewards.totalPoints % baseXP;
    const nextLevelPoints = baseXP;
    return { level, currentLevelPoints, nextLevelPoints };
  };

  const getRecentTransactions = (limit: number = 10) => {
    return rewards.transactions.slice(0, limit);
  };

  const getTotalEarningsByType = (type: RewardTransaction['type']) => {
    return rewards.transactions
      .filter(t => t.type === type)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const canAccessPremiumFeature = (
    feature: keyof PlayerRewards['premiumFeatures'],
    wlcBalance = rewards.totalWLC
  ) => {
    return getPremiumFeaturesForWlc(wlcBalance)[feature];
  };

  const getFeatureUnlockRequirement = (feature: keyof PlayerRewards['premiumFeatures']) => {
    const requirements = {
      advancedCharts: 5,
      exclusiveContent: 10,
      portfolioAnalytics: 25,
      tradingSignals: 50,
      prioritySupport: 100,
    };
    return requirements[feature];
  };

  const getTradingPowerValue = (wlcBalance = rewards.totalWLC) => {
    // Trading power can be used for:
    // - Reduced trading fees
    // - Access to premium market data
    // - Early access to new features
    // - Exclusive trading competitions
    return rewards.unclaimedRewards.tradingPower + (wlcBalance * WLC_TO_TRADING_POWER_RATE);
  };

  const spendTradingPower = async (amount: number, description: string) => {
    const currentTradingPower = getTradingPowerValue();
    if (currentTradingPower < amount) {
      throw new Error('Insufficient Trading Power');
    }

    // Deduct from unclaimed first, then from WLC if needed
    let remaining = amount;
    let newUnclaimedTP = rewards.unclaimedRewards.tradingPower;
    let newTotalWLC = rewards.totalWLC;

    if (newUnclaimedTP >= remaining) {
      newUnclaimedTP -= remaining;
      remaining = 0;
    } else {
      remaining -= newUnclaimedTP;
      newUnclaimedTP = 0;
      const wlcToSpend = Math.ceil(remaining / WLC_TO_TRADING_POWER_RATE);
      newTotalWLC -= wlcToSpend;
    }

    const transaction: RewardTransaction = {
      id: Date.now().toString(),
      type: 'trading_bonus',
      amount: -amount,
      currency: 'trading_power',
      description: `Spent: ${description}`,
      timestamp: new Date(),
      source: 'Trading Power System',
    };

    const newRewards = {
      ...rewards,
      totalWLC: newTotalWLC,
      unclaimedRewards: {
        ...rewards.unclaimedRewards,
        tradingPower: newUnclaimedTP,
      },
      transactions: [transaction, ...rewards.transactions].slice(0, 100),
    };

    await saveRewards(newRewards);
    return true;
  };

  return {
    rewards,
    addReward,
    claimRewards,
    refreshRewards: () => loadRewards(true),
    checkDailyBonus,
    getRewardMultiplier,
    getPlayerLevel,
    getRecentTransactions,
    getTotalEarningsByType,
    canAccessPremiumFeature,
    getFeatureUnlockRequirement,
    getTradingPowerValue,
    spendTradingPower,
    POINT_TO_COIN_RATE,
    POINT_TO_WLC_RATE,
    WLC_TO_TRADING_POWER_RATE,
  };
}