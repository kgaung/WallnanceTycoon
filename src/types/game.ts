export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  category: 'trading' | 'learning' | 'portfolio' | 'social' | 'milestone';
  requirement: {
    type: 'trade_count' | 'profit_amount' | 'lesson_complete' | 'portfolio_value' | 'streak_days' | 'special';
    target: number;
    current?: number;
  };
  reward: {
    type: 'coins' | 'points' | 'badge' | 'unlock' | 'wlc';
    amount: number;
    description: string;
  };
  unlocked: boolean;
  unlockedAt?: Date;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  emoji: string;
  type: 'market_crash' | 'bull_run' | 'news_event' | 'special_offer' | 'challenge';
  startTime: Date;
  endTime: Date;
  isActive: boolean;
  effects: {
    coinMultipliers?: Record<string, number>;
    tradingFeeDiscount?: number;
    bonusRewards?: number;
    specialUnlocks?: string[];
  };
  requirements?: {
    minLevel?: number;
    minPortfolioValue?: number;
    completedAchievements?: string[];
  };
}

// ✅ NEW: Single trade transaction record
export interface Transaction {
  id: string;
  timestamp: string;
  type: 'buy' | 'sell';
  coinName: string;
  ticker?: string;
  quantity: number;
  pricePerUnit: number;
  totalValue: number;
  fee: number;
  profitLoss?: number;
  balanceAfter: number;
}

// ✅ NEW: PlayerStats used inside usePlayerFinances
export interface PlayerStats {
  totalTrades: number;
  profitableTrades: number;
  totalProfit: number;
  biggestWin: number;
  biggestLoss: number;
  joinDate: Date;
  transactions: Transaction[];
}

export interface PlayerProfile {
  id: string;
  username: string;
  level: number;
  experience: number;
  experienceToNext: number;
  totalPoints: number;
  joinDate: Date;
  lastActive: Date;
  totalTrades: number;
  profitableTrades: number;
  totalProfit: number;
  biggestWin: number;
  biggestLoss: number;
  favoriteAsset: string;
  lessonsCompleted: number;
  quizzesCompleted: number;
  streakDays: number;
  maxStreak: number;
  achievements: Achievement[];
  badges: string[];
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  riskTolerance: 'conservative' | 'moderate' | 'aggressive';
}

export interface LearningQuest {
  id: string;
  title: string;
  description: string;
  category: 'beginner' | 'intermediate' | 'advanced';
  lessons: LearningLesson[];
  quiz: QuizQuestion[];
  rewards: {
    points: number;
    coins: number;
    achievement?: string;
    wlc?: number;
  };
  completed: boolean;
  progress: number;
}

export interface LearningLesson {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'interactive' | 'simulation';
  estimatedTime: number;
  completed: boolean;
  rewards: {
    points: number;
    coins: number;
    achievement?: string;
    wlc?: number;
  };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  type: 'trade_volume' | 'profit_target' | 'lesson_complete' | 'quiz_score';
  target: number;
  progress: number;
  reward: {
    points: number;
    coins: number;
    multiplier?: number;
    wlc?: number;
  };
  expiresAt: Date;
  completed: boolean;
}

export interface RewardSystem {
  dailyBonus: {
    day: number;
    claimed: boolean;
    reward: number;
  };
  weeklyBonus: {
    week: number;
    claimed: boolean;
    reward: number;
  };
  referralRewards: {
    code: string;
    referrals: number;
    totalRewards: number;
  };
}
