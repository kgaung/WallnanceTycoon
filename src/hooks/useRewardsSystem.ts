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
  currentStreak: number;
  maxStreak: number;
  lastClaimDate: string | null;
  transactions: RewardTransaction[];
  unclaimedRewards: {
    points: number;
    coins: number;
    wlc: number;
  };
  learningMilestones: {
    lessonsCompleted: number;
    perfectQuizzes: number;
    streakRecord: number;
    totalStudyTime: number; // in minutes
  };
}

export function useRewardsSystem() {
  const [rewards, setRewards] = useState<PlayerRewards>({
    totalPoints: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastClaimDate: null,
    transactions: [],
    unclaimedRewards: {
      points: 0,
      coins: 0,
      wlc: 0,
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
  const claimInFlightRef = useRef<Promise<PlayerRewards['unclaimedRewards']> | null>(null);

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
      const savedRewards = { ...data };
      delete savedRewards.premiumFeatures;
      delete savedRewards.totalWLC;
      delete savedRewards.lifetimeEarnings;
      const savedUnclaimedRewards = { ...data.unclaimedRewards };
      delete savedUnclaimedRewards.tradingPower;
      const loadedRewards: PlayerRewards = {
        ...rewardsRef.current,
        ...savedRewards,
        transactions: Array.isArray(savedRewards.transactions)
          ? savedRewards.transactions.map((transaction: RewardTransaction) => ({
              ...transaction,
              timestamp: new Date(transaction.timestamp),
            }))
          : [],
        learningMilestones: {
          ...rewardsRef.current.learningMilestones,
          ...savedRewards.learningMilestones,
        },
        unclaimedRewards: {
          ...rewardsRef.current.unclaimedRewards,
          ...savedUnclaimedRewards,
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
      learningMilestones: updatedMilestones,
      unclaimedRewards: {
        points: currentRewards.unclaimedRewards.points + (claimPoints ? finalPoints : 0),
        coins: currentRewards.unclaimedRewards.coins + bonusCoins,
        wlc: currentRewards.unclaimedRewards.wlc + bonusWLC,
      },
      transactions: [transaction, ...currentRewards.transactions].slice(0, 100),
    };

    await saveRewards(newRewards);
    return transaction;
  };

  const claimRewards = async (
    creditCurrencies?: (
      claim: PlayerRewards['unclaimedRewards'],
      idempotencyKey: string
    ) => Promise<void>
  ) => {
    if (claimInFlightRef.current) return claimInFlightRef.current;

    const pendingClaim = (async () => {
      const currentRewards = isLoadedRef.current ? rewardsRef.current : await loadRewards();
      if (
        currentRewards.unclaimedRewards.points === 0 &&
        currentRewards.unclaimedRewards.coins === 0 &&
        currentRewards.unclaimedRewards.wlc === 0
      ) {
        return { points: 0, coins: 0, wlc: 0 };
      }

      const claimedRewards = { ...currentRewards.unclaimedRewards };
      const newRewards = {
        ...currentRewards,
        unclaimedRewards: {
          points: 0,
          coins: 0,
          wlc: 0,
        },
      };
      const idempotencyKey = [
        'reward-claim',
        currentRewards.transactions[0]?.id ?? 'legacy',
        claimedRewards.points,
        claimedRewards.coins,
        claimedRewards.wlc,
      ].join(':');

      if (claimedRewards.points > 0) {
        await addLearningPoints(claimedRewards.points);
      }

      try {
        await creditCurrencies?.(claimedRewards, idempotencyKey);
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
      return claimedRewards;
    })();

    claimInFlightRef.current = pendingClaim;
    try {
      return await pendingClaim;
    } finally {
      if (claimInFlightRef.current === pendingClaim) claimInFlightRef.current = null;
    }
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

  return {
    rewards,
    addReward,
    claimRewards,
    refreshRewards: () => loadRewards(true),
    checkDailyBonus,
    getRewardMultiplier,
    getPlayerLevel,
    getRecentTransactions,
    POINT_TO_COIN_RATE,
    POINT_TO_WLC_RATE,
  };
}