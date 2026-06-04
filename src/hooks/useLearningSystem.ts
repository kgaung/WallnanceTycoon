import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLearningStore, POINTS_TO_WLC_RATE, POINTS_TO_COINS_RATE } from './Learningstore';
import { LearningQuest, LearningLesson, DailyChallenge } from '@/src/types/game';

// ── Storage Keys ──────────────────────────────────────────────────────────────
const QUESTS_KEY     = '@wallnance_quests';
const CHALLENGES_KEY = '@wallnance_challenges';
const STREAK_KEY     = '@wallnance_streak';
const LESSONS_KEY    = '@wallnance_lessons_completed';

// ── Default Quest Data ────────────────────────────────────────────────────────
const DEFAULT_QUESTS: LearningQuest[] = [
  {
    id: 'quest_beginner_1',
    title: 'Trading Basics',
    description: 'Learn the fundamentals of crypto trading and market analysis.',
    category: 'beginner',
    progress: 0,
    completed: false,
    rewards: { points: 500, coins: 5000, wlc: 5 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_b1_1',
        title: 'What is Crypto Trading?',
        content: 'Crypto trading involves buying and selling digital assets to profit from price changes.',
        estimatedTime: 5,
        type: 'text',
        completed: false,
        rewards: { points: 100, coins: 1000, wlc: 1 },
      },
      {
        id: 'lesson_b1_2',
        title: 'Understanding Market Prices',
        content: 'Market prices are determined by supply and demand. When more people buy, prices rise.',
        estimatedTime: 5,
        type: 'text',
        completed: false,
        rewards: { points: 100, coins: 1000, wlc: 1 },
      },
      {
        id: 'lesson_b1_3',
        title: 'Reading Candlestick Charts',
        content: 'Candlestick charts show open, close, high, and low prices in a given period.',
        estimatedTime: 8,
        type: 'interactive',
        completed: false,
        rewards: { points: 150, coins: 1500, wlc: 2 },
      },
      {
        id: 'lesson_b1_4',
        title: 'Risk Management Basics',
        content: 'Never invest more than you can afford to lose. Use stop-losses to protect capital.',
        estimatedTime: 7,
        type: 'text',
        completed: false,
        rewards: { points: 150, coins: 1500, wlc: 1 },
      },
    ],
  },
  {
    id: 'quest_beginner_2',
    title: 'Portfolio Building',
    description: 'Learn how to build and diversify a crypto portfolio.',
    category: 'beginner',
    progress: 0,
    completed: false,
    rewards: { points: 600, coins: 6000, wlc: 6 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_b2_1',
        title: 'What is a Portfolio?',
        content: 'A portfolio is a collection of assets. Diversification reduces risk.',
        estimatedTime: 5,
        type: 'text',
        completed: false,
        rewards: { points: 100, coins: 1000, wlc: 1 },
      },
      {
        id: 'lesson_b2_2',
        title: 'Asset Allocation',
        content: 'Spreading investments across different assets reduces exposure to single-asset risk.',
        estimatedTime: 6,
        type: 'text',
        completed: false,
        rewards: { points: 120, coins: 1200, wlc: 1 },
      },
      {
        id: 'lesson_b2_3',
        title: 'Tracking Performance',
        content: 'Use P&L (Profit and Loss) to measure your portfolio performance over time.',
        estimatedTime: 5,
        type: 'interactive',
        completed: false,
        rewards: { points: 100, coins: 1000, wlc: 1 },
      },
    ],
  },
  {
    id: 'quest_intermediate_1',
    title: 'Technical Analysis',
    description: 'Master chart patterns and technical indicators.',
    category: 'intermediate',
    progress: 0,
    completed: false,
    rewards: { points: 1000, coins: 10000, wlc: 12 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_i1_1',
        title: 'Support & Resistance',
        content: 'Support is a price floor where buying interest is strong. Resistance is a price ceiling.',
        estimatedTime: 8,
        type: 'text',
        completed: false,
        rewards: { points: 200, coins: 2000, wlc: 2 },
      },
      {
        id: 'lesson_i1_2',
        title: 'Moving Averages',
        content: 'Moving averages smooth price data to identify trends. MA crossovers signal momentum shifts.',
        estimatedTime: 10,
        type: 'interactive',
        completed: false,
        rewards: { points: 250, coins: 2500, wlc: 3 },
      },
      {
        id: 'lesson_i1_3',
        title: 'RSI Indicator',
        content: 'RSI measures momentum. Above 70 = overbought, below 30 = oversold.',
        estimatedTime: 8,
        type: 'simulation',
        completed: false,
        rewards: { points: 200, coins: 2000, wlc: 3 },
      },
      {
        id: 'lesson_i1_4',
        title: 'MACD Strategy',
        content: 'MACD measures the relationship between two moving averages to find trend direction.',
        estimatedTime: 10,
        type: 'interactive',
        completed: false,
        rewards: { points: 250, coins: 2500, wlc: 4 },
      },
    ],
  },
  {
    id: 'quest_advanced_1',
    title: 'Advanced Trading Strategies',
    description: 'Learn professional-level trading techniques.',
    category: 'advanced',
    progress: 0,
    completed: false,
    rewards: { points: 2000, coins: 20000, wlc: 25 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_a1_1',
        title: 'Swing Trading',
        content: 'Swing trading captures gains over days or weeks by riding momentum waves.',
        estimatedTime: 12,
        type: 'simulation',
        completed: false,
        rewards: { points: 400, coins: 4000, wlc: 5 },
      },
      {
        id: 'lesson_a1_2',
        title: 'Arbitrage Opportunities',
        content: 'Arbitrage exploits price differences across markets for risk-free profit.',
        estimatedTime: 10,
        type: 'text',
        completed: false,
        rewards: { points: 400, coins: 4000, wlc: 5 },
      },
      {
        id: 'lesson_a1_3',
        title: 'Leveraged Trading Risks',
        content: 'Leverage amplifies gains AND losses. A 10x position can wipe out your account on a 10% move.',
        estimatedTime: 12,
        type: 'simulation',
        completed: false,
        rewards: { points: 500, coins: 5000, wlc: 8 },
      },
      {
        id: 'lesson_a1_4',
        title: 'Market Sentiment Analysis',
        content: 'Fear and greed drive markets. Contrarian traders buy fear and sell greed.',
        estimatedTime: 10,
        type: 'interactive',
        completed: false,
        rewards: { points: 400, coins: 4000, wlc: 7 },
      },
    ],
  },
];

// ── Default Daily Challenges ──────────────────────────────────────────────────
const makeDailyExpiry = (): Date => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

const DEFAULT_CHALLENGES: DailyChallenge[] = [
  {
    id: 'challenge_trades',
    title: 'Active Trader',
    description: 'Complete 3 trades today',
    emoji: '📈',
    type: 'trade_volume',
    progress: 0,
    target: 3,
    completed: false,
    expiresAt: makeDailyExpiry(),
    reward: { points: 200, coins: 2000 },
  },
  {
    id: 'challenge_profit',
    title: 'Profit Hunter',
    description: 'Make a profitable trade',
    emoji: '💰',
    type: 'profit_target',
    progress: 0,
    target: 1,
    completed: false,
    expiresAt: makeDailyExpiry(),
    reward: { points: 300, coins: 3000, multiplier: 1.5 },
  },
  {
    id: 'challenge_lesson',
    title: 'Daily Learner',
    description: 'Complete 1 lesson today',
    emoji: '📚',
    type: 'lesson_complete',
    progress: 0,
    target: 1,
    completed: false,
    expiresAt: makeDailyExpiry(),
    reward: { points: 150, coins: 1500 },
  },
];

// ── Helper ────────────────────────────────────────────────────────────────────
const calculateQuestProgress = (lessons: LearningLesson[]): number => {
  if (lessons.length === 0) return 0;
  const done = lessons.filter((l) => l.completed).length;
  return Math.round((done / lessons.length) * 100);
};

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useLearningSystem() {
  const [quests, setQuests] = useState<LearningQuest[]>(DEFAULT_QUESTS);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallenge[]>(DEFAULT_CHALLENGES);
  const [streakDays, setStreakDays] = useState(0);
  const [totalLessonsCompleted, setTotalLessonsCompleted] = useState(0);

  const totalPoints = useLearningStore((s) => s.totalPoints);
  const setTotalPoints = useLearningStore((s) => s.setTotalPoints);

  // ── Load persisted data on mount ──────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const [questsStr, challengesStr, streakStr, lessonsStr] = await Promise.all([
          AsyncStorage.getItem(QUESTS_KEY),
          AsyncStorage.getItem(CHALLENGES_KEY),
          AsyncStorage.getItem(STREAK_KEY),
          AsyncStorage.getItem(LESSONS_KEY),
        ]);

        if (questsStr) setQuests(JSON.parse(questsStr));
        if (challengesStr) {
          // Re-hydrate expiresAt as Date objects after JSON.parse
          const parsed: DailyChallenge[] = JSON.parse(challengesStr);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const hydrated = parsed.map((c) => ({ ...c, expiresAt: new Date(c.expiresAt) }));
          // Reset challenges if all expired (new day)
          const allExpired = hydrated.every((c) => new Date(c.expiresAt) < today);
          setDailyChallenges(allExpired ? DEFAULT_CHALLENGES : hydrated);
        }
        if (streakStr) setStreakDays(parseInt(streakStr, 10));
        if (lessonsStr) setTotalLessonsCompleted(parseInt(lessonsStr, 10));
      } catch (e) {
        console.error('useLearningSystem: load error', e);
      }
    };
    load();
  }, []);

  // ── Persist helpers ───────────────────────────────────────────────────────
  const saveQuests = async (updated: LearningQuest[]) => {
    setQuests(updated);
    await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(updated));
  };

  const saveChallenges = async (updated: DailyChallenge[]) => {
    setDailyChallenges(updated);
    await AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(updated));
  };

  // ── completeLesson ────────────────────────────────────────────────────────
  const completeLesson = useCallback(
    async (
      questId: string,
      lessonId: string
    ): Promise<{
      pointsEarned: number;
      wlcEarned: number;
      coinsEarned: number;
      streakBonus: boolean;
      bonusType: string | null;
    }> => {
      const updatedQuests = quests.map((q) => {
        if (q.id !== questId) return q;
        const updatedLessons = q.lessons.map((l) => {
          if (l.id !== lessonId || l.completed) return l;
          return { ...l, completed: true };
        });
        return {
          ...q,
          lessons: updatedLessons,
          progress: calculateQuestProgress(updatedLessons),
          completed: updatedLessons.every((l) => l.completed),
        };
      });

      const quest = updatedQuests.find((q) => q.id === questId);
      const lesson = quest?.lessons.find((l) => l.id === lessonId);

      if (!lesson) {
        return { pointsEarned: 0, wlcEarned: 0, coinsEarned: 0, streakBonus: false, bonusType: null };
      }

      const basePoints = lesson.rewards?.points ?? 100;
      const baseWlc    = lesson.rewards?.wlc    ?? 0;
      const baseCoins  = lesson.rewards?.coins   ?? 1000;

      const multiplier   = Math.min(1 + streakDays * 0.1, 2);
      const pointsEarned = Math.round(basePoints * multiplier);
      const wlcEarned    = Math.round(baseWlc    * multiplier);
      const coinsEarned  = Math.round(baseCoins  * multiplier);
      const streakBonus  = streakDays > 0;

      const isFirstLesson = totalLessonsCompleted === 0;
      const bonusType = isFirstLesson ? 'first_time' : streakBonus ? 'streak' : null;

      const currentPoints = useLearningStore.getState().totalPoints;
      setTotalPoints(currentPoints + pointsEarned);

      const newLessonCount = totalLessonsCompleted + 1;
      setTotalLessonsCompleted(newLessonCount);
      await AsyncStorage.setItem(LESSONS_KEY, newLessonCount.toString());

      // Update lesson_complete challenge progress
      const updatedChallenges = dailyChallenges.map((c) => {
        if (c.type !== 'lesson_complete' || c.completed) return c;
        const newProgress = c.progress + 1;
        return { ...c, progress: newProgress, completed: newProgress >= c.target };
      });
      await saveChallenges(updatedChallenges);

      await saveQuests(updatedQuests);

      return { pointsEarned, wlcEarned, coinsEarned, streakBonus, bonusType };
    },
    [quests, dailyChallenges, streakDays, totalLessonsCompleted, setTotalPoints]
  );

  // ── completeQuiz ──────────────────────────────────────────────────────────
  const completeQuiz = useCallback(
    async (questId: string, score: number): Promise<{ pointsEarned: number }> => {
      const basePoints   = 200;
      const pointsEarned = Math.round(basePoints * (score / 100));
      const currentPoints = useLearningStore.getState().totalPoints;
      setTotalPoints(currentPoints + pointsEarned);
      return { pointsEarned };
    },
    [setTotalPoints]
  );

  // ── Getters ───────────────────────────────────────────────────────────────
  const getQuestsByCategory = useCallback(
    (category: LearningQuest['category']): LearningQuest[] =>
      quests.filter((q) => q.category === category),
    [quests]
  );

  const getCompletedQuests = useCallback(
    (): LearningQuest[] => quests.filter((q) => q.completed),
    [quests]
  );

  const getEstimatedRewards = useCallback(
    (
      questId: string,
      lessonId?: string
    ): { points: number; coins: number; wlc: number } => {
      const quest = quests.find((q) => q.id === questId);
      if (!quest) return { points: 0, coins: 0, wlc: 0 };

      if (lessonId) {
        const lesson = quest.lessons.find((l) => l.id === lessonId);
        return {
          points: lesson?.rewards?.points ?? 100,
          coins:  lesson?.rewards?.coins  ?? 1000,
          wlc:    lesson?.rewards?.wlc    ?? 0,
        };
      }

      return {
        points: quest.rewards?.points ?? 500,
        coins:  quest.rewards?.coins  ?? 5000,
        wlc:    quest.rewards?.wlc    ?? 5,
      };
    },
    [quests]
  );

  // ── Return ────────────────────────────────────────────────────────────────
  return {
    quests,
    dailyChallenges,
    streakDays,
    totalLessonsCompleted,
    totalPoints,
    completeLesson,
    completeQuiz,
    getQuestsByCategory,
    getCompletedQuests,
    getEstimatedRewards,
  };
}