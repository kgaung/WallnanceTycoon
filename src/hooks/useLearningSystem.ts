import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addLearningPoints,
  hydrateLearningPoints,
  useLearningStore,
  POINTS_TO_WLC_RATE,
  POINTS_TO_COINS_RATE,
} from './Learningstore';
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
  {
    id: 'quest_beginner_stocks',
    title: 'Company Stock Fundamentals',
    description: 'Learn what company shares represent and what can move their prices.',
    category: 'beginner',
    progress: 0,
    completed: false,
    rewards: { points: 700, coins: 7000 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_stock_1',
        title: 'What Does a Share Represent?',
        content: 'A share is a small ownership stake in a company. Shareholders may benefit when a company grows, but prices can also fall.',
        estimatedTime: 5,
        type: 'text',
        completed: false,
        rewards: { points: 120, coins: 1200 },
      },
      {
        id: 'lesson_stock_2',
        title: 'Earnings and Company Growth',
        content: 'Earnings reports show how much a company earned and spent. Investors compare results with expectations to judge its outlook.',
        estimatedTime: 6,
        type: 'text',
        completed: false,
        rewards: { points: 140, coins: 1400 },
      },
      {
        id: 'lesson_stock_3',
        title: 'Why Stock Prices Move',
        content: 'Company news, business results, and investor expectations can all change demand for a stock and move its market price.',
        estimatedTime: 6,
        type: 'interactive',
        completed: false,
        rewards: { points: 140, coins: 1400 },
      },
    ],
  },
  {
    id: 'quest_intermediate_market_context',
    title: 'Market News & Sentiment',
    description: 'Connect headlines, investor sentiment, and market reactions.',
    category: 'intermediate',
    progress: 0,
    completed: false,
    rewards: { points: 900, coins: 9000 },
    quiz: [],
    lessons: [
      {
        id: 'lesson_sentiment_1',
        title: 'Reading a Market Headline',
        content: 'Separate a reported fact from an opinion. A headline can attract attention, but check the underlying details before acting.',
        estimatedTime: 5,
        type: 'text',
        completed: false,
        rewards: { points: 150, coins: 1500 },
      },
      {
        id: 'lesson_sentiment_2',
        title: 'Fear, Optimism, and Price',
        content: 'Investor expectations can amplify market moves. Strong optimism may push prices up, while fear can increase selling pressure.',
        estimatedTime: 7,
        type: 'text',
        completed: false,
        rewards: { points: 160, coins: 1600 },
      },
      {
        id: 'lesson_sentiment_3',
        title: 'Avoiding Emotional Trades',
        content: 'Pause before reacting to sudden price moves. Revisit your goals, risk limits, and available information before making a decision.',
        estimatedTime: 6,
        type: 'simulation',
        completed: false,
        rewards: { points: 160, coins: 1600 },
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

const createDefaultChallenges = (): DailyChallenge[] => [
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
    id: 'challenge_market_regular',
    title: 'Market Regular',
    description: 'Complete 5 trades today',
    emoji: '🏦',
    type: 'trade_volume',
    progress: 0,
    target: 5,
    completed: false,
    expiresAt: makeDailyExpiry(),
    reward: { points: 350, coins: 5250 },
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

const DEFAULT_CHALLENGES = createDefaultChallenges();

const getLocalDayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const addMissingDefaultQuests = (quests: LearningQuest[]): LearningQuest[] => {
  const questIds = new Set(quests.map((quest) => quest.id));
  const missingQuests = DEFAULT_QUESTS.filter((quest) => !questIds.has(quest.id));
  return [...quests, ...missingQuests];
};

const addMissingDailyChallenges = (challenges: DailyChallenge[]): DailyChallenge[] => {
  const challengeIds = new Set(challenges.map((challenge) => challenge.id));
  const missingChallenges = createDefaultChallenges().filter(
    (challenge) => !challengeIds.has(challenge.id)
  );
  return [...challenges, ...missingChallenges];
};

// ── Helper ────────────────────────────────────────────────────────────────────
const calculateQuestProgress = (lessons: LearningLesson[]): number => {
  if (lessons.length === 0) return 0;
  const done = lessons.filter((l) => l.completed).length;
  return Math.round((done / lessons.length) * 100);
};

type TrackedChallengeType = 'trade_volume' | 'profit_target';
type ChallengeProgressListener = (challenges: DailyChallenge[]) => void;

const challengeProgressListeners = new Set<ChallengeProgressListener>();
let challengeProgressQueue: Promise<void> = Promise.resolve();

export const subscribeDailyChallengeProgress = (listener: ChallengeProgressListener) => {
  challengeProgressListeners.add(listener);
  return () => {
    challengeProgressListeners.delete(listener);
  };
};

export const recordDailyChallengeProgress = async (
  type: TrackedChallengeType,
  creditCoins?: (amount: number, idempotencyKey: string) => Promise<void>,
  eventMultiplier: number = 1
): Promise<number> => {
  const update = async () => {
    const stored = await AsyncStorage.getItem(CHALLENGES_KEY);
    let challenges = stored
      ? (JSON.parse(stored) as DailyChallenge[]).map((challenge) => ({
          ...challenge,
          expiresAt: new Date(challenge.expiresAt),
        }))
      : createDefaultChallenges();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
      challenges.length === 0 ||
      challenges.every((challenge) => challenge.expiresAt.getTime() < today.getTime())
    ) {
      challenges = createDefaultChallenges();
    } else {
      challenges = addMissingDailyChallenges(challenges);
    }

    let pointsEarned = 0;
    let coinsEarned = 0;
    const completedChallengeKeys: string[] = [];
    const updatedChallenges = challenges.map((challenge) => {
      if (
        challenge.type !== type ||
        challenge.completed ||
        challenge.expiresAt.getTime() < Date.now()
      ) {
        return challenge;
      }

      const progress = Math.min(challenge.progress + 1, challenge.target);
      const completed = progress >= challenge.target;
      if (completed) {
        const multiplier =
          (challenge.reward.multiplier ?? 1) * Math.max(1, eventMultiplier);
        const basePoints = challenge.reward.points;
        pointsEarned += Math.floor(basePoints * multiplier);
        coinsEarned += Math.floor(
          (challenge.reward.coins ?? basePoints * POINTS_TO_COINS_RATE) * multiplier
        );
        completedChallengeKeys.push(
          `daily-challenge:${challenge.id}:${challenge.expiresAt.getTime()}`
        );
      }
      return { ...challenge, progress, completed };
    });

    if (coinsEarned > 0 && !creditCoins) {
      throw new Error('A wallet credit handler is required to complete this challenge.');
    }

    if (pointsEarned > 0) await addLearningPoints(pointsEarned);
    try {
      if (coinsEarned > 0 && creditCoins) {
        await creditCoins(coinsEarned, completedChallengeKeys.sort().join('|'));
      }
      await AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(updatedChallenges));
    } catch (error) {
      if (pointsEarned > 0) {
        try {
          await addLearningPoints(-pointsEarned);
        } catch (rollbackError) {
          console.error('Failed to restore points after challenge update error:', rollbackError);
        }
      }
      throw error;
    }

    challengeProgressListeners.forEach((listener) => listener(updatedChallenges));
    return pointsEarned;
  };

  const result = challengeProgressQueue.then(update, update);
  challengeProgressQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
};

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useLearningSystem() {
  const [quests, setQuests] = useState<LearningQuest[]>(DEFAULT_QUESTS);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallenge[]>(DEFAULT_CHALLENGES);
  const [streakDays, setStreakDays] = useState(0);
  const [totalLessonsCompleted, setTotalLessonsCompleted] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const loadPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const completionInFlight = useRef(new Set<string>());
  const completedLessonIds = useRef(new Set<string>());

  const totalPoints = useLearningStore((s) => s.totalPoints);

  useEffect(() => {
    return subscribeDailyChallengeProgress(setDailyChallenges);
  }, []);

  useEffect(() => {
    let active = true;
    let currentDay = getLocalDayKey(new Date());

    const refreshForNewDay = () => {
      const today = getLocalDayKey(new Date());
      if (!active || today === currentDay) return;
      currentDay = today;
      const freshChallenges = createDefaultChallenges();
      setDailyChallenges(freshChallenges);
      void AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(freshChallenges))
        .then(() => challengeProgressListeners.forEach((listener) => listener(freshChallenges)))
        .catch((error) => console.error('Could not refresh daily challenges:', error));
    };

    const timer = setInterval(refreshForNewDay, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // ── Load persisted data on mount ──────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      await hydrateLearningPoints();
      try {
        const [questsStr, challengesStr, streakStr, lessonsStr] = await Promise.all([
          AsyncStorage.getItem(QUESTS_KEY),
          AsyncStorage.getItem(CHALLENGES_KEY),
          AsyncStorage.getItem(STREAK_KEY),
          AsyncStorage.getItem(LESSONS_KEY),
        ]);

        if (questsStr) {
          const parsedQuests: LearningQuest[] = JSON.parse(questsStr);
          const updatedQuests = addMissingDefaultQuests(parsedQuests);
          setQuests(updatedQuests);
          completedLessonIds.current = new Set(
            updatedQuests.flatMap((quest) =>
              quest.lessons
                .filter((lesson) => lesson.completed)
                .map((lesson) => `${quest.id}:${lesson.id}`)
            )
          );
          if (updatedQuests.length !== parsedQuests.length) {
            await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(updatedQuests));
          }
        } else {
          await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(DEFAULT_QUESTS));
        }
        if (challengesStr) {
          // Re-hydrate expiresAt as Date objects after JSON.parse
          const parsed: DailyChallenge[] = JSON.parse(challengesStr);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const hydrated = parsed.map((c) => ({ ...c, expiresAt: new Date(c.expiresAt) }));
          // Reset challenges if all expired (new day)
          const allExpired = hydrated.every((c) => new Date(c.expiresAt) < today);
          const currentChallenges = allExpired
            ? createDefaultChallenges()
            : addMissingDailyChallenges(hydrated);
          setDailyChallenges(currentChallenges);
          if (allExpired || currentChallenges.length !== hydrated.length) {
            await AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(currentChallenges));
          }
        }
        if (streakStr) setStreakDays(parseInt(streakStr, 10));
        if (lessonsStr) setTotalLessonsCompleted(parseInt(lessonsStr, 10));
      } catch (e) {
        console.error('useLearningSystem: load error', e);
        throw e;
      }
    };
    const pendingLoad = load();
    loadPromiseRef.current = pendingLoad;
    pendingLoad
      .catch((error) => console.error('useLearningSystem: initialization failed', error))
      .finally(() => setIsLoading(false));
  }, []);

  // ── Persist helpers ───────────────────────────────────────────────────────
  // ── completeLesson ────────────────────────────────────────────────────────
  const completeLesson = useCallback(
    async (
      questId: string,
      lessonId: string,
      rewardMultiplier: number = 1,
      eventMultiplier: number = 1
    ): Promise<{
      pointsEarned: number;
      wlcEarned: number;
      coinsEarned: number;
      streakBonus: boolean;
      bonusType: string | null;
      questBonusPoints: number;
      challengeBonusPoints: number;
    }> => {
      await loadPromiseRef.current;
      const completionKey = `${questId}:${lessonId}`;
      if (completionInFlight.current.has(completionKey)) {
        return {
          pointsEarned: 0,
          wlcEarned: 0,
          coinsEarned: 0,
          streakBonus: false,
          bonusType: null,
          questBonusPoints: 0,
          challengeBonusPoints: 0,
        };
      }

      completionInFlight.current.add(completionKey);
      try {
        const currentQuest = quests.find((q) => q.id === questId);
        const currentLesson = currentQuest?.lessons.find((l) => l.id === lessonId);

        if (
          !currentQuest ||
          !currentLesson ||
          currentLesson.completed ||
          completedLessonIds.current.has(completionKey)
        ) {
          return {
            pointsEarned: 0,
            wlcEarned: 0,
            coinsEarned: 0,
            streakBonus: false,
            bonusType: null,
            questBonusPoints: 0,
            challengeBonusPoints: 0,
          };
        }

        const updatedQuests = quests.map((quest) => {
          if (quest.id !== questId) return quest;
          const updatedLessons = quest.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, completed: true } : lesson
          );
          return {
            ...quest,
            lessons: updatedLessons,
            progress: calculateQuestProgress(updatedLessons),
            completed: updatedLessons.every((lesson) => lesson.completed),
          };
        });

        const updatedQuest = updatedQuests.find((quest) => quest.id === questId)!;
        const newlyCompletedQuest = !currentQuest.completed && updatedQuest.completed;
        const streakMultiplier = Math.min(Math.max(1, rewardMultiplier), 3);
        const multiplier = Math.min(
          streakMultiplier * Math.max(1, eventMultiplier),
          5
        );
        const pointsEarned = Math.round((currentLesson.rewards?.points ?? 100) * multiplier);
        const questBonusPoints = newlyCompletedQuest
          ? Math.round((currentQuest.rewards?.points ?? 0) * multiplier)
          : 0;
        let challengeBonusPoints = 0;

        const updatedChallenges = dailyChallenges.map((challenge) => {
          if (
            challenge.type !== 'lesson_complete' ||
            challenge.completed ||
            new Date(challenge.expiresAt).getTime() < Date.now()
          ) {
            return challenge;
          }

          const progress = Math.min(challenge.progress + 1, challenge.target);
          const completed = progress >= challenge.target;
          if (completed) challengeBonusPoints += challenge.reward.points;
          return { ...challenge, progress, completed };
        });

        const totalPointsEarned = pointsEarned + questBonusPoints + challengeBonusPoints;
        const newLessonCount = totalLessonsCompleted + 1;

        await addLearningPoints(totalPointsEarned);
        try {
          await Promise.all([
            AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(updatedQuests)),
            AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(updatedChallenges)),
            AsyncStorage.setItem(LESSONS_KEY, newLessonCount.toString()),
          ]);
        } catch (error) {
          try {
            await Promise.all([
              AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(quests)),
              AsyncStorage.setItem(CHALLENGES_KEY, JSON.stringify(dailyChallenges)),
              AsyncStorage.setItem(LESSONS_KEY, totalLessonsCompleted.toString()),
            ]);
            await addLearningPoints(-totalPointsEarned);
          } catch (rollbackError) {
            console.error('Failed to roll back an incomplete lesson reward:', rollbackError);
          }
          throw error;
        }

        setQuests(updatedQuests);
        setDailyChallenges(updatedChallenges);
        setTotalLessonsCompleted(newLessonCount);
        completedLessonIds.current.add(completionKey);
        challengeProgressListeners.forEach((listener) => listener(updatedChallenges));

        const streakBonus = streakMultiplier > 1;
        const bonusType = totalLessonsCompleted === 0 ? 'first_time' : streakBonus ? 'streak' : null;
        const totalRewardPoints = pointsEarned + questBonusPoints + challengeBonusPoints;

        return {
          pointsEarned: totalRewardPoints,
          wlcEarned: Math.floor(totalRewardPoints / POINTS_TO_WLC_RATE),
          coinsEarned: totalRewardPoints * POINTS_TO_COINS_RATE,
          streakBonus,
          bonusType,
          questBonusPoints,
          challengeBonusPoints,
        };
      } finally {
        completionInFlight.current.delete(completionKey);
      }
    },
    [quests, dailyChallenges, totalLessonsCompleted]
  );

  // ── completeQuiz ──────────────────────────────────────────────────────────
  const completeQuiz = useCallback(
    async (questId: string, score: number): Promise<{ pointsEarned: number }> => {
      const basePoints   = 200;
      const pointsEarned = Math.round(basePoints * (Math.min(100, Math.max(0, score)) / 100));
      await addLearningPoints(pointsEarned);
      return { pointsEarned };
    },
    []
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
        const points = lesson?.rewards?.points ?? 100;
        return {
          points,
          coins: points * POINTS_TO_COINS_RATE,
          wlc: Math.floor(points / POINTS_TO_WLC_RATE),
        };
      }

      const points = quest.rewards?.points ?? 500;
      return {
        points,
        coins: points * POINTS_TO_COINS_RATE,
        wlc: Math.floor(points / POINTS_TO_WLC_RATE),
      };
    },
    [quests]
  );

  // ── Return ────────────────────────────────────────────────────────────────
  return {
    quests,
    dailyChallenges,
    streakDays,
    isLoading,
    totalLessonsCompleted,
    totalPoints,
    completeLesson,
    completeQuiz,
    getQuestsByCategory,
    getCompletedQuests,
    getEstimatedRewards,
  };
}
