import React, { useState, useEffect, useRef } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Modal,
  ScrollView, useWindowDimensions, Alert,
} from 'react-native';
import Text from '@/src/components/LocalizedText';
import {
  BookOpen, Trophy, Target, Clock,
  CircleCheck as CheckCircle, Star, Gift,
  TrendingUp, Coins,
} from 'lucide-react-native';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { useRouter } from 'expo-router';

import { useLearningSystem } from '@/src/hooks/useLearningSystem';
import {
  useLearningStore,
  POINTS_TO_COINS_RATE,
  POINTS_TO_WLC_RATE,
} from '@/src/hooks/Learningstore';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useAchievements } from '@/src/hooks/useAchievements';
import { useRewardsSystem } from '@/src/hooks/useRewardsSystem';
import { useGameEvents } from '@/src/hooks/useGameEvents';
import { LearningQuest, LearningLesson, DailyChallenge } from '@/src/types/game';
import LessonModal from '@/src/components/learning/LessonModal';
import AchievementNotification from '@/src/components/notifications/AchievementNotification';
import RewardsModal from '@/src/components/rewards/RewardsModal';
import MochiAccent from '@/src/components/branding/MochiAccent';


export default function LearnAndEarnScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;
  const isNarrowScreen = width < 360;

  const {
    quests,
    dailyChallenges,
    totalLessonsCompleted,
    isLoading,
    completeLesson,
    getQuestsByCategory,
    getCompletedQuests,
    getEstimatedRewards,
  } = useLearningSystem();

  const {
    wlcBalance,
    redeemPointsForWLC,
    isLoading: financeIsLoading,
  } = usePlayerFinances();

  const { checkAchievement } = useAchievements();
  const {
    rewards,
    checkDailyBonus,
    getRewardMultiplier,
    addReward,
    refreshRewards,
  } = useRewardsSystem();
  const { activeEvents, getBonusRewardMultiplier } = useGameEvents();

  const [selectedTab, setSelectedTab] = useState<'quests' | 'challenges' | 'progress'>('quests');
  const [selectedLesson, setSelectedLesson] = useState<LearningLesson | null>(null);
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showRewardsModal, setShowRewardsModal] = useState(false);
  const [newAchievement, setNewAchievement] = useState<any>(null);
  const [lessonCompleteResult, setLessonCompleteResult] = useState<any>(null);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isRewardsReady, setIsRewardsReady] = useState(false);
  const [showExchangeConfirm, setShowExchangeConfirm] = useState(false);
  const [exchangeFeedback, setExchangeFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // ✅ FIX 1: Refs hold stable copies so async handlers never see stale state
  const selectedQuestRef = useRef<LearningQuest | null>(null);
  const selectedLessonRef = useRef<LearningLesson | null>(null);

  useEffect(() => {
    checkDailyBonus().catch((error) => {
      console.error('Could not load daily learning bonus:', error);
    }).finally(() => setIsRewardsReady(true));
  }, []);

  // ✅ FIX 2: Always read live points from Zustand store directly for accurate UI
  const liveTotalPoints = useLearningStore((s) => s.totalPoints);
  const wlcFromPoints = Math.floor(liveTotalPoints / POINTS_TO_WLC_RATE);

  // ─── handleLessonPress ───────────────────────────────────────────────────────
  const handleLessonPress = (quest: LearningQuest, lesson: LearningLesson) => {
    // ✅ FIX 3: Write to both state (for render) and ref (for async callbacks)
    selectedQuestRef.current = quest;
    selectedLessonRef.current = lesson;
    setSelectedLesson(lesson);
    setShowLessonModal(true);
  };

  // ─── handleLessonComplete ────────────────────────────────────────────────────
  const handleLessonComplete = async (lessonId: string) => {
    // ✅ FIX 4: Read from ref — never null even after modal close triggers re-render
    const quest = selectedQuestRef.current;
    if (!quest) {
      console.warn('⚠️ No quest selected when completing lesson');
      return;
    }

    // Close modal AFTER capturing quest ref, before async work
    setShowLessonModal(false);

    let result;
    try {
      result = await completeLesson(
        quest.id,
        lessonId,
        getRewardMultiplier(),
        getBonusRewardMultiplier()
      );
    } catch (error) {
      console.error('Error completing lesson:', error);
      Alert.alert('Error', 'Could not complete lesson. Please try again.');
      return;
    }

    if (result.pointsEarned <= 0) return;

    setLessonCompleteResult(result);
    setTimeout(() => setLessonCompleteResult(null), 4000);

    try {
      const bonusType =
        result.bonusType === 'first_time' || result.bonusType === 'streak'
          ? result.bonusType
          : undefined;
      await addReward(
        'lesson_complete',
        result.pointsEarned,
        `Completed lesson: ${selectedLessonRef.current?.title ?? lessonId}`,
        `lesson:${quest.id}:${lessonId}`,
        1,
        bonusType,
        false
      );
    } catch (error) {
      console.error('Could not save lesson currency rewards:', error);
      Alert.alert(
        'Lesson completed',
        'Your points were saved, but the bonus currency rewards could not be saved.'
      );
    }

    try {
      const newAchievements = await checkAchievement('lesson', totalLessonsCompleted + 1);
      if (newAchievements?.length > 0) setNewAchievement(newAchievements[0]);
    } catch (error) {
      console.error('Could not check lesson achievements:', error);
    }
  };

// ─── handleRedeemWLC ─────────────────────────────────────────────────────────
const handleRedeemWLC = () => {
  const livePts = useLearningStore.getState().totalPoints;

  if (financeIsLoading) {
    setExchangeFeedback({ type: 'error', message: 'Your WLC wallet is still loading. Try again in a moment.' });
    return;
  }

  if (livePts < POINTS_TO_WLC_RATE) {
    setExchangeFeedback({
      type: 'error',
      message: `You need at least ${POINTS_TO_WLC_RATE} points. Your current balance is ${livePts}.`,
    });
    return;
  }

  setExchangeFeedback(null);
  setShowExchangeConfirm(true);
};

const confirmRedeemWLC = async () => {
  const pointsToExchange = useLearningStore.getState().totalPoints;
  setShowExchangeConfirm(false);
  setIsRedeeming(true);

  try {
    const result = await redeemPointsForWLC(pointsToExchange);
    setExchangeFeedback({
      type: result.success ? 'success' : 'error',
      message: result.success
        ? `${result.message} Remaining points stay in your balance.`
        : result.message,
    });
  } catch (error) {
    console.error('WLC exchange failed:', error);
    setExchangeFeedback({
      type: 'error',
      message: 'The exchange could not be completed. Your points were not spent; please try again.',
    });
  } finally {
    setIsRedeeming(false);
  }
};

const activeRewardMultiplier = Math.min(
  5,
  getRewardMultiplier() * getBonusRewardMultiplier()
);
  // ─── Helpers ─────────────────────────────────────────────────────────────────
  const getCategoryColor = (category: LearningQuest['category']) => {
    switch (category) {
      case 'beginner':     return Colors.success[500];
      case 'intermediate': return Colors.warning[500];
      case 'advanced':     return Colors.error[500];
      default:             return Colors.neutral[500];
    }
  };

  // ─── Quest Card ──────────────────────────────────────────────────────────────
  const QuestCard = ({ quest }: { quest: LearningQuest }) => {
    const estimatedRewards = getEstimatedRewards(quest.id);
    const multiplier = activeRewardMultiplier;
    const estimatedPoints = Math.floor(estimatedRewards.points * multiplier);

    return (
      <View style={[styles.questCard, isSmallScreen && styles.questCardSmall]}>
        <View style={styles.questHeader}>
          <View style={styles.questTitleRow}>
            <Text style={[styles.questTitle, isSmallScreen && styles.questTitleSmall]}>
              {quest.title}
            </Text>
            <View style={[
              styles.categoryBadge,
              { backgroundColor: getCategoryColor(quest.category) },
              isSmallScreen && styles.categoryBadgeSmall,
            ]}>
              <Text style={[styles.categoryText, isSmallScreen && styles.categoryTextSmall]}>
                {quest.category.toUpperCase()}
              </Text>
            </View>
          </View>
          {quest.completed && (
            <View style={[styles.completedBadge, isSmallScreen && styles.completedBadgeSmall]}>
              <CheckCircle size={isSmallScreen ? 16 : 20} color={Colors.success[500]} />
            </View>
          )}
        </View>

        <Text style={[styles.questDescription, isSmallScreen && styles.questDescriptionSmall]}>
          {quest.description}
        </Text>

        {/* Progress Bar */}
        <View style={[styles.progressContainer, isSmallScreen && styles.progressContainerSmall]}>
          <View style={[styles.progressBar, isSmallScreen && styles.progressBarSmall]}>
            <View style={[styles.progressFill, { width: `${quest.progress}%` }]} />
          </View>
          <Text style={[styles.progressText, isSmallScreen && styles.progressTextSmall]}>
            {quest.progress}%
          </Text>
        </View>

        {/* Lessons */}
        <View style={[styles.lessonsContainer, isSmallScreen && styles.lessonsContainerSmall]}>
          {quest.lessons.map((lesson: LearningLesson, index: number) => {
            const lessonRewards = getEstimatedRewards(quest.id, lesson.id);
            const lessonPoints = Math.floor(lessonRewards.points * multiplier);
            return (
              <TouchableOpacity
                key={lesson.id}
                style={[
                  styles.lessonItem,
                  lesson.completed && styles.lessonItemCompleted,
                  isSmallScreen && styles.lessonItemSmall,
                ]}
                disabled={isLoading || !isRewardsReady}
                onPress={() => handleLessonPress(quest, lesson)}
              >
                <View style={styles.lessonInfo}>
                  <Text style={[
                    styles.lessonTitle,
                    lesson.completed && styles.lessonTitleCompleted,
                    isSmallScreen && styles.lessonTitleSmall,
                  ]}>
                    {index + 1}. {lesson.title}
                  </Text>
                  <View style={styles.lessonMeta}>
                    <Clock size={isSmallScreen ? 12 : 14} color={Colors.neutral[500]} />
                    <Text style={[styles.lessonTime, isSmallScreen && styles.lessonTimeSmall]}>
                      {lesson.estimatedTime} min
                    </Text>
                    <View style={[styles.rewardPreview, isSmallScreen && styles.rewardPreviewSmall]}>
                      <Star size={isSmallScreen ? 10 : 12} color={Colors.warning[500]} />
                      <Text style={[styles.rewardPreviewText, isSmallScreen && styles.rewardPreviewTextSmall]}>
                        {lessonPoints} pts
                      </Text>
                      {Math.floor(lessonPoints / POINTS_TO_WLC_RATE) > 0 && (
                        <Text style={[styles.wlcPreviewText, isSmallScreen && styles.rewardPreviewTextSmall]}>
                          · {Math.floor(lessonPoints / POINTS_TO_WLC_RATE)} WLC
                        </Text>
                      )}
                      {multiplier > 1 && (
                        <View style={[styles.multiplierBadge, isSmallScreen && styles.multiplierBadgeSmall]}>
                          <Text style={[styles.multiplierText, isSmallScreen && styles.multiplierTextSmall]}>
                            {multiplier}x
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
                {lesson.completed && (
                  <CheckCircle size={isSmallScreen ? 16 : 20} color={Colors.success[500]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Quest Rewards Footer */}
        <View style={[styles.rewardsContainer, isSmallScreen && styles.rewardsContainerSmall]}>
          <Text style={[styles.rewardsTitle, isSmallScreen && styles.rewardsTitleSmall]}>
            Quest Completion Rewards:
          </Text>
          <View style={[styles.rewardsGrid, isSmallScreen && styles.rewardsGridSmall]}>
            <View style={styles.rewardItem}>
              <Text style={[styles.rewardIcon, isSmallScreen && styles.rewardIconSmall]}>⭐</Text>
              <Text style={[styles.rewardValue, isSmallScreen && styles.rewardValueSmall]}>
                {estimatedPoints}
              </Text>
              <Text style={[styles.rewardLabel, isSmallScreen && styles.rewardLabelSmall]}>Points</Text>
            </View>
            <View style={styles.rewardItem}>
              <Text style={[styles.rewardIcon, isSmallScreen && styles.rewardIconSmall]}>💰</Text>
              <Text style={[styles.rewardValue, isSmallScreen && styles.rewardValueSmall]}>
                {(estimatedPoints * POINTS_TO_COINS_RATE).toLocaleString()}
              </Text>
              <Text style={[styles.rewardLabel, isSmallScreen && styles.rewardLabelSmall]}>Coins</Text>
            </View>
            <View style={styles.rewardItem}>
              <Text style={[styles.rewardIcon, isSmallScreen && styles.rewardIconSmall]}>🪙</Text>
              <Text style={[styles.rewardValue, isSmallScreen && styles.rewardValueSmall]}>
                {Math.floor(estimatedPoints / POINTS_TO_WLC_RATE)}
              </Text>
              <Text style={[styles.rewardLabel, isSmallScreen && styles.rewardLabelSmall]}>WLC</Text>
            </View>
          </View>
          {multiplier > 1 && (
            <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
              🔥 {multiplier}x streak bonus active!
            </Text>
          )}
        </View>
      </View>
    );
  };

  // ─── Challenge Card ──────────────────────────────────────────────────────────
  const ChallengeCard = ({ challenge }: { challenge: DailyChallenge }) => {
    const progress = challenge.target > 0
      ? Math.min((challenge.progress / challenge.target) * 100, 100)
      : 0;
    const challengeMultiplier = challenge.reward.multiplier ?? 1;

    return (
      <View style={[
        styles.challengeCard,
        challenge.completed && styles.challengeCardCompleted,
        isSmallScreen && styles.challengeCardSmall,
      ]}>
      <View style={styles.challengeHeader}>
        <Text style={[styles.challengeEmoji, isSmallScreen && styles.challengeEmojiSmall]}>
          {challenge.emoji}
        </Text>
        <View style={styles.challengeInfo}>
          <Text style={[styles.challengeTitle, isSmallScreen && styles.challengeTitleSmall]}>
            {challenge.title}
          </Text>
          <Text style={[styles.challengeDescription, isSmallScreen && styles.challengeDescriptionSmall]}>
            {challenge.description}
          </Text>
        </View>
        {challenge.completed && (
          <View style={[styles.completedBadge, isSmallScreen && styles.completedBadgeSmall]}>
            <CheckCircle size={isSmallScreen ? 16 : 20} color={Colors.success[500]} />
          </View>
        )}
      </View>

      <View style={[styles.progressContainer, isSmallScreen && styles.progressContainerSmall]}>
        <View style={[styles.progressBar, isSmallScreen && styles.progressBarSmall]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progress}%` },
            ]}
          />
        </View>
        <Text style={[styles.progressText, isSmallScreen && styles.progressTextSmall]}>
          {challenge.progress}/{challenge.target}
        </Text>
      </View>

      <View style={[styles.challengeReward, isSmallScreen && styles.challengeRewardSmall]}>
        <View style={styles.challengeRewardGrid}>
          <View style={styles.challengeRewardItem}>
            <Text style={[styles.challengeRewardValue, isSmallScreen && styles.challengeRewardValueSmall]}>
              {Math.floor(challenge.reward.points * (challenge.reward.multiplier ?? 1))}
            </Text>
            <Text style={[styles.challengeRewardLabel, isSmallScreen && styles.challengeRewardLabelSmall]}>
              Points
            </Text>
          </View>
          <View style={styles.challengeRewardItem}>
            <Text style={[styles.challengeRewardValue, isSmallScreen && styles.challengeRewardValueSmall]}>
              {(challenge.reward.coins * challengeMultiplier).toLocaleString()}
            </Text>
            <Text style={[styles.challengeRewardLabel, isSmallScreen && styles.challengeRewardLabelSmall]}>
              Coins
            </Text>
          </View>
        </View>
      </View>
    </View>
    );
  };

  const hasUnclaimedRewards =
    rewards.unclaimedRewards.points > 0 ||
    rewards.unclaimedRewards.coins > 0 ||
    rewards.unclaimedRewards.wlc > 0;

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>

        {exchangeFeedback && (
          <View style={[
            styles.exchangeFeedback,
            exchangeFeedback.type === 'success'
              ? styles.exchangeFeedbackSuccess
              : styles.exchangeFeedbackError,
          ]}>
            <Text style={styles.exchangeFeedbackText}>{exchangeFeedback.message}</Text>
          </View>
        )}

        {/* Lesson completion banner */}
        {lessonCompleteResult && (
          <View style={[styles.successBanner, isSmallScreen && styles.successBannerSmall]}>
            <Text style={[styles.successText, isSmallScreen && styles.successTextSmall]}>
              🎉 Lesson Complete! +{lessonCompleteResult.pointsEarned} pts
            </Text>
            <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
              Coins and WLC rewards are ready to claim in Rewards.
            </Text>
            {lessonCompleteResult.questBonusPoints > 0 && (
              <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
                🏆 Quest complete: +{lessonCompleteResult.questBonusPoints} bonus points!
              </Text>
            )}
            {lessonCompleteResult.challengeBonusPoints > 0 && (
              <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
                🎯 Daily challenge: +{lessonCompleteResult.challengeBonusPoints} points!
              </Text>
            )}
            {lessonCompleteResult.streakBonus && (
              <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
                🔥 Streak bonus applied!
              </Text>
            )}
            {lessonCompleteResult.bonusType === 'first_time' && (
              <Text style={[styles.bonusText, isSmallScreen && styles.bonusTextSmall]}>
                🌟 First lesson bonus!
              </Text>
            )}
          </View>
        )}

        {/* Header */}
        <View style={[styles.header, isSmallScreen && styles.headerSmall]}>
          <View style={[styles.headerTop, isNarrowScreen && styles.headerTopNarrow]}>
            <View style={styles.learnTitleRow}>
              <Text numberOfLines={isNarrowScreen ? 1 : undefined} style={[styles.title, isSmallScreen && styles.titleSmall, isNarrowScreen && styles.titleNarrow]}>Learn & Earn</Text>
              <MochiAccent size={isSmallScreen ? 32 : 38} />
            </View>
            <TouchableOpacity
              style={[
                styles.rewardsButton,
                hasUnclaimedRewards && styles.rewardsButtonActive,
                isSmallScreen && styles.rewardsButtonSmall,
                isNarrowScreen && styles.rewardsButtonNarrow,
              ]}
              onPress={() => setShowRewardsModal(true)}
            >
              <Gift size={isSmallScreen ? 16 : 20}
                color={hasUnclaimedRewards ? Colors.warning[600] : Colors.primary[600]} />
              <Text style={[
                styles.rewardsButtonText,
                hasUnclaimedRewards && styles.rewardsButtonTextActive,
                isSmallScreen && styles.rewardsButtonTextSmall,
              ]}>
                {hasUnclaimedRewards ? 'Claim!' : 'Rewards'}
              </Text>
              {hasUnclaimedRewards && (
                <View style={[styles.notificationDot, isSmallScreen && styles.notificationDotSmall]} />
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.subtitle, isSmallScreen && styles.subtitleSmall]}>
            Learn trading basics, complete challenges, and earn in-game rewards.
          </Text>

          {/* Stats bar */}
          {/* ✅ FIX 6: Stats bar now uses liveTotalPoints from Zustand, not rewards.totalPoints */}
          <View style={[styles.statsContainer, isSmallScreen && styles.statsContainerSmall]}>
            <View style={[styles.statItem, isSmallScreen && styles.statItemSmall]}>
              <BookOpen size={isSmallScreen ? 16 : 20} color={Colors.primary[500]} />
              <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
                {totalLessonsCompleted}
              </Text>
              <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Lessons</Text>
            </View>
            <View style={[styles.statItem, isSmallScreen && styles.statItemSmall]}>
              <Trophy size={isSmallScreen ? 16 : 20} color={Colors.warning[500]} />
              {/* ✅ Use liveTotalPoints — the authoritative source from Zustand */}
              <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
                {liveTotalPoints.toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Points</Text>
            </View>
            <View style={[styles.statItem, isSmallScreen && styles.statItemSmall]}>
              <Star size={isSmallScreen ? 16 : 20} color={Colors.accent[500]} />
              <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
                {rewards.currentStreak}
              </Text>
              <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Streak</Text>
            </View>
            <View style={[styles.statItem, isSmallScreen && styles.statItemSmall]}>
              <Coins size={isSmallScreen ? 16 : 20} color={Colors.primary[400]} />
              <Text style={[styles.statValue, styles.wlcStatValue, isSmallScreen && styles.statValueSmall]}>
                {wlcBalance}
              </Text>
              <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>WLC</Text>
            </View>
          </View>

          {activeEvents.length > 0 && (
            <TouchableOpacity
              style={styles.activeEventBanner}
              onPress={() => router.push('/events')}
            >
              <Text style={styles.activeEventEmoji}>{activeEvents[0].emoji}</Text>
              <View style={styles.activeEventCopy}>
                <Text style={styles.activeEventLabel}>LIVE GAME EVENT</Text>
                <Text style={styles.activeEventTitle}>{activeEvents[0].title}</Text>
              </View>
              <Text style={styles.activeEventAction}>VIEW →</Text>
            </TouchableOpacity>
          )}

          {/* WLC Exchange Banner — uses liveTotalPoints for accurate threshold check */}
          {liveTotalPoints >= POINTS_TO_WLC_RATE && (
            <View style={[
              styles.wlcExchangeBanner,
              isSmallScreen && styles.wlcExchangeBannerSmall,
              isNarrowScreen && styles.wlcExchangeBannerNarrow,
            ]}>
              <View style={[styles.wlcExchangeLeft, isNarrowScreen && styles.wlcExchangeLeftNarrow]}>
                <Text style={[styles.wlcExchangeTitle, isSmallScreen && styles.wlcExchangeTitleSmall]}>
                  🪙 {liveTotalPoints} pts available
                </Text>
                <Text style={[styles.wlcExchangeSub, isSmallScreen && styles.wlcExchangeSubSmall]}>
                  Exchange for {wlcFromPoints} WLC  ({POINTS_TO_WLC_RATE} pts = 1 WLC)
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.wlcExchangeButton,
                  isRedeeming && styles.wlcExchangeButtonDisabled,
                  isSmallScreen && styles.wlcExchangeButtonSmall,
                  isNarrowScreen && styles.wlcExchangeButtonNarrow,
                ]}
                onPress={handleRedeemWLC}
                disabled={isRedeeming}
              >
                <Text style={[styles.wlcExchangeButtonText, isSmallScreen && styles.wlcExchangeButtonTextSmall]}>
                  {isRedeeming ? 'Processing…' : 'Exchange →'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Streak multiplier banner */}
          {activeRewardMultiplier > 1 && (
            <View style={[styles.multiplierDisplay, isSmallScreen && styles.multiplierDisplaySmall]}>
              <TrendingUp size={isSmallScreen ? 16 : 20} color={Colors.warning[600]} />
              <Text style={[styles.multiplierDisplayText, isSmallScreen && styles.multiplierDisplayTextSmall]}>
                🔥 {activeRewardMultiplier}x reward boost active
                {activeEvents.length > 0 ? ` · ${activeEvents[0].title}` : ' · streak bonus'}
              </Text>
            </View>
          )}
        </View>

        {/* Tab Navigation */}
        <View style={[styles.tabContainer, isSmallScreen && styles.tabContainerSmall]}>
          {(['quests', 'challenges', 'progress'] as const).map((tab) => {
            const Icon = tab === 'quests' ? BookOpen : tab === 'challenges' ? Target : Trophy;
            const label = tab === 'quests' ? 'Quests' : tab === 'challenges' ? 'Daily' : 'Progress';
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tab,
                  selectedTab === tab && styles.activeTab,
                  isSmallScreen && styles.tabSmall,
                ]}
                onPress={() => setSelectedTab(tab)}
              >
                <Icon
                  size={isSmallScreen ? 16 : 20}
                  color={selectedTab === tab ? Colors.primary[600] : Colors.neutral[400]}
                />
                <Text style={[
                  styles.tabText,
                  selectedTab === tab && styles.activeTabText,
                  isSmallScreen && styles.tabTextSmall,
                ]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Content */}
        {selectedTab === 'quests' && (
          <View style={styles.tabContent}>
            {quests.map((quest: LearningQuest) => <QuestCard key={quest.id} quest={quest} />)}
          </View>
        )}

        {selectedTab === 'challenges' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
              Daily Challenges
            </Text>
            {dailyChallenges.map((c: DailyChallenge) => <ChallengeCard key={c.id} challenge={c} />)}
          </View>
        )}

        {selectedTab === 'progress' && (
          <View style={styles.tabContent}>
            <View style={[styles.progressSection, isSmallScreen && styles.progressSectionSmall]}>
              <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
                Learning Progress
              </Text>

              {/* WLC summary card */}
              <View style={[styles.wlcSummaryCard, isSmallScreen && styles.progressCardSmall]}>
                <Text style={[styles.progressCardTitle, isSmallScreen && styles.progressCardTitleSmall]}>
                  🪙 WLC Wallet
                </Text>
                <View style={styles.wlcSummaryRow}>
                  <View style={styles.wlcSummaryItem}>
                    <Text style={styles.wlcSummaryValue}>{wlcBalance}</Text>
                    <Text style={styles.wlcSummaryLabel}>WLC Balance</Text>
                  </View>
                  <View style={styles.wlcSummaryDivider} />
                  <View style={styles.wlcSummaryItem}>
                    {/* ✅ liveTotalPoints for accurate display */}
                    <Text style={styles.wlcSummaryValue}>{liveTotalPoints}</Text>
                    <Text style={styles.wlcSummaryLabel}>Pts to Exchange</Text>
                  </View>
                  <View style={styles.wlcSummaryDivider} />
                  <View style={styles.wlcSummaryItem}>
                    <Text style={styles.wlcSummaryValue}>{wlcFromPoints}</Text>
                    <Text style={styles.wlcSummaryLabel}>WLC Available</Text>
                  </View>
                </View>
                {liveTotalPoints >= POINTS_TO_WLC_RATE && (
                  <TouchableOpacity
                    style={[styles.wlcExchangeButton, { marginTop: 12, alignSelf: 'center' }]}
                    onPress={handleRedeemWLC}
                    disabled={isRedeeming}
                  >
                    <Text style={styles.wlcExchangeButtonText}>
                      {isRedeeming ? 'Processing…' : `Exchange ${liveTotalPoints} pts → ${wlcFromPoints} WLC`}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Overall completion */}
              <View style={[styles.progressCard, isSmallScreen && styles.progressCardSmall]}>
                <Text style={[styles.progressCardTitle, isSmallScreen && styles.progressCardTitleSmall]}>
                  Overall Completion
                </Text>
                <View style={[styles.progressContainer, isSmallScreen && styles.progressContainerSmall]}>
                  <View style={[styles.progressBar, isSmallScreen && styles.progressBarSmall]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${quests.length > 0 ? (getCompletedQuests().length / quests.length) * 100 : 0}%` },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, isSmallScreen && styles.progressTextSmall]}>
                    {quests.length > 0
                      ? Math.round((getCompletedQuests().length / quests.length) * 100)
                      : 0}%
                  </Text>
                </View>
              </View>

              {/* Per-category progress */}
              {(['beginner', 'intermediate', 'advanced'] as const).map(category => {
                const categoryQuests = getQuestsByCategory(category);
                const completed = categoryQuests.filter((q: LearningQuest) => q.completed).length;
                const pct = categoryQuests.length > 0
                  ? (completed / categoryQuests.length) * 100 : 0;
                return (
                  <View key={category} style={[styles.categoryProgress, isSmallScreen && styles.categoryProgressSmall]}>
                    <Text style={[styles.categoryTitle, isSmallScreen && styles.categoryTitleSmall]}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </Text>
                    <View style={[styles.progressContainer, isSmallScreen && styles.progressContainerSmall]}>
                      <View style={[styles.progressBar, isSmallScreen && styles.progressBarSmall]}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${pct}%`, backgroundColor: getCategoryColor(category) },
                          ]}
                        />
                      </View>
                      <Text style={[styles.progressText, isSmallScreen && styles.progressTextSmall]}>
                        {completed}/{categoryQuests.length}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showExchangeConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExchangeConfirm(false)}
      >
        <View style={styles.exchangeModalOverlay}>
          <View style={[styles.exchangeModalCard, isSmallScreen && styles.exchangeModalCardSmall]}>
            <View style={styles.exchangeModalIcon}>
              <Coins size={28} color={Colors.warning[600]} />
            </View>
            <Text style={[styles.exchangeModalTitle, isSmallScreen && styles.exchangeModalTitleSmall]}>
              Exchange points
            </Text>
            <Text style={styles.exchangeModalDescription}>
              Convert {wlcFromPoints * POINTS_TO_WLC_RATE} points into {wlcFromPoints} WLC.
              {'\n'}Your remaining {liveTotalPoints % POINTS_TO_WLC_RATE} points stay in your balance.
            </Text>
            <View style={styles.exchangeRate}>
              <Text style={styles.exchangeRateText}>
                {POINTS_TO_WLC_RATE} points = 1 WLC
              </Text>
            </View>
            <View style={styles.exchangeModalActions}>
              <TouchableOpacity
                style={styles.exchangeCancelButton}
                onPress={() => setShowExchangeConfirm(false)}
                disabled={isRedeeming}
              >
                <Text style={styles.exchangeCancelText}>Keep points</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.exchangeConfirmButton, isRedeeming && styles.wlcExchangeButtonDisabled]}
                onPress={confirmRedeemWLC}
                disabled={isRedeeming}
              >
                <Text style={styles.exchangeConfirmText}>
                  {isRedeeming ? 'Exchanging…' : `Get ${wlcFromPoints} WLC`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <LessonModal
        lesson={selectedLesson}
        visible={showLessonModal}
        onClose={() => setShowLessonModal(false)}
        onComplete={handleLessonComplete}
      />
      <RewardsModal
        visible={showRewardsModal}
        onClose={() => {
          setShowRewardsModal(false);
          refreshRewards().catch((error) => {
            console.error('Could not refresh rewards after closing:', error);
          });
        }}
      />
      <AchievementNotification
        achievement={newAchievement}
        visible={!!newAchievement}
        onHide={() => setNewAchievement(null)}
      />
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollView: { flex: 1 },
  contentContainer: {
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.xxl,
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
  },

  exchangeFeedback: {
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.md,
    borderWidth: 1,
  },
  exchangeFeedbackSuccess: {
    backgroundColor: Colors.success[50],
    borderColor: Colors.success[200],
  },
  exchangeFeedbackError: {
    backgroundColor: Colors.error[50],
    borderColor: Colors.error[200],
  },
  exchangeFeedbackText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 13,
    color: Colors.text,
  },
  successBanner: {
    backgroundColor: Colors.success[100],
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: Colors.success[500],
  },
  successBannerSmall: { padding: Layout.spacing.sm, marginBottom: Layout.spacing.md },
  successText: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.success[700], marginBottom: 4 },
  successTextSmall: { fontSize: 14 },
  bonusText: { fontFamily: 'Nunito-SemiBold', fontSize: 12, color: Colors.warning[600] },
  bonusTextSmall: { fontSize: 10 },

  header: {
    marginBottom: Layout.spacing.xl,
    marginTop: Layout.spacing.md,
    padding: Layout.spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.medium,
  },
  headerSmall: { marginBottom: Layout.spacing.lg, marginTop: Layout.spacing.sm, padding: Layout.spacing.md },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Layout.spacing.xs },
  learnTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Layout.spacing.sm },
  headerTopNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: Layout.spacing.xs },
  title: { fontFamily: 'Nunito-Bold', fontSize: 32, color: Colors.text },
  titleSmall: { fontSize: 24 },
  titleNarrow: { fontSize: 22 },
  subtitle: { fontFamily: 'Nunito-Regular', fontSize: 18, color: Colors.neutral[600], marginBottom: Layout.spacing.lg },
  subtitleSmall: { fontSize: 14, marginBottom: Layout.spacing.md },

  rewardsButton: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary[50], paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, position: 'relative' },
  rewardsButtonSmall: { paddingHorizontal: 8, paddingVertical: 4, gap: 2 },
  rewardsButtonNarrow: { alignSelf: 'flex-end' },
  rewardsButtonActive: { backgroundColor: Colors.warning[100] },
  rewardsButtonText: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.primary[600] },
  rewardsButtonTextSmall: { fontSize: 12 },
  rewardsButtonTextActive: { color: Colors.warning[700] },
  notificationDot: { position: 'absolute', top: -2, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.error[500] },
  notificationDotSmall: { width: 6, height: 6, borderRadius: 3 },

  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: Colors.background, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.lg, borderWidth: 1, borderColor: Colors.border, marginBottom: Layout.spacing.md },
  statsContainerSmall: { padding: Layout.spacing.md, marginBottom: Layout.spacing.sm },
  statItem: { alignItems: 'center', gap: Layout.spacing.xs },
  statItemSmall: { gap: Layout.spacing.xs / 2 },
  statValue: { fontFamily: 'Nunito-Bold', fontSize: 20, color: Colors.text },
  statValueSmall: { fontSize: 16 },
  statLabel: { fontFamily: 'Nunito-Regular', fontSize: 12, color: Colors.neutral[600] },
  statLabelSmall: { fontSize: 10 },
  wlcStatValue: { color: Colors.primary[600] },
  activeEventBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.warning[50],
    borderWidth: 1,
    borderColor: Colors.warning[200],
  },
  activeEventEmoji: { fontSize: 24 },
  activeEventCopy: { flex: 1 },
  activeEventLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 9,
    letterSpacing: 0.8,
    color: Colors.warning[700],
  },
  activeEventTitle: {
    marginTop: 1,
    fontFamily: 'Nunito-Bold',
    fontSize: 13,
    color: Colors.neutral[800],
  },
  activeEventAction: {
    fontFamily: 'Nunito-Bold',
    fontSize: 10,
    color: Colors.warning[700],
  },

  wlcExchangeBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.primary[50], borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md, marginBottom: Layout.spacing.md,
    borderWidth: 1, borderColor: Colors.primary[200],
  },
  wlcExchangeBannerSmall: { padding: Layout.spacing.sm },
  wlcExchangeBannerNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: Layout.spacing.sm },
  wlcExchangeLeft: { flex: 1 },
  wlcExchangeLeftNarrow: { width: '100%', flex: 0 },
  wlcExchangeTitle: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.primary[700] },
  wlcExchangeTitleSmall: { fontSize: 12 },
  wlcExchangeSub: { fontFamily: 'Nunito-Regular', fontSize: 11, color: Colors.primary[500], marginTop: 2 },
  wlcExchangeSubSmall: { fontSize: 10 },
  wlcExchangeButton: { backgroundColor: Colors.primary[600], paddingHorizontal: 14, paddingVertical: 8, borderRadius: Layout.borderRadius.md },
  wlcExchangeButtonSmall: { paddingHorizontal: 10, paddingVertical: 6 },
  wlcExchangeButtonNarrow: { alignSelf: 'flex-end' },
  wlcExchangeButtonDisabled: { backgroundColor: Colors.neutral[400] },
  wlcExchangeButtonText: { fontFamily: 'Nunito-Bold', fontSize: 13, color: '#fff' },
  wlcExchangeButtonTextSmall: { fontSize: 11 },

  multiplierDisplay: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm, backgroundColor: Colors.warning[100], borderRadius: Layout.borderRadius.md, padding: Layout.spacing.md, borderLeftWidth: 4, borderLeftColor: Colors.warning[500] },
  multiplierDisplaySmall: { padding: Layout.spacing.sm, gap: Layout.spacing.xs },
  multiplierDisplayText: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.warning[700], flex: 1 },
  multiplierDisplayTextSmall: { fontSize: 12 },

  tabContainer: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: Layout.borderRadius.lg, padding: 4, marginBottom: Layout.spacing.lg, ...Layout.shadows.small },
  tabContainerSmall: { marginBottom: Layout.spacing.md },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, borderRadius: Layout.borderRadius.md },
  tabSmall: { paddingVertical: 8, gap: 2 },
  activeTab: { backgroundColor: Colors.primary[50] },
  tabText: { fontFamily: 'Nunito-SemiBold', fontSize: 14, color: Colors.neutral[400] },
  tabTextSmall: { fontSize: 12 },
  activeTabText: { color: Colors.primary[600] },
  tabContent: { flex: 1 },
  sectionTitle: { fontFamily: 'Nunito-Bold', fontSize: 20, color: Colors.primary[700], marginBottom: Layout.spacing.lg },
  sectionTitleSmall: { fontSize: 18, marginBottom: Layout.spacing.md },

  questCard: { backgroundColor: Colors.card, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.lg, marginBottom: Layout.spacing.lg, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 4, borderLeftColor: Colors.primary[500], ...Layout.shadows.medium },
  questCardSmall: { padding: Layout.spacing.md, marginBottom: Layout.spacing.md },
  questHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Layout.spacing.md },
  questTitleRow: { flex: 1 },
  questTitle: { fontFamily: 'Nunito-Bold', fontSize: 18, color: Colors.neutral[800], marginBottom: 4 },
  questTitleSmall: { fontSize: 16 },
  categoryBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, alignSelf: 'flex-start' },
  categoryBadgeSmall: { paddingHorizontal: 6, paddingVertical: 1 },
  categoryText: { fontFamily: 'Nunito-Bold', fontSize: 10, color: Colors.card },
  categoryTextSmall: { fontSize: 8 },
  completedBadge: { padding: 4 },
  completedBadgeSmall: { padding: 2 },
  questDescription: { fontFamily: 'Nunito-Regular', fontSize: 14, color: Colors.neutral[600], lineHeight: 20, marginBottom: Layout.spacing.md },
  questDescriptionSmall: { fontSize: 12, lineHeight: 18 },

  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm, marginBottom: Layout.spacing.md },
  progressContainerSmall: { gap: Layout.spacing.xs, marginBottom: Layout.spacing.sm },
  progressBar: { flex: 1, height: 8, backgroundColor: Colors.neutral[200], borderRadius: 4 },
  progressBarSmall: { height: 6 },
  progressFill: { height: '100%', backgroundColor: Colors.primary[500], borderRadius: 4 },
  progressText: { fontFamily: 'Nunito-SemiBold', fontSize: 12, color: Colors.neutral[600], minWidth: 40 },
  progressTextSmall: { fontSize: 10, minWidth: 30 },

  lessonsContainer: { gap: Layout.spacing.sm, marginBottom: Layout.spacing.md },
  lessonsContainerSmall: { gap: Layout.spacing.xs, marginBottom: Layout.spacing.sm },
  lessonItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.background, borderRadius: Layout.borderRadius.md, padding: Layout.spacing.md, borderLeftWidth: 4, borderLeftColor: Colors.neutral[300] },
  lessonItemSmall: { padding: Layout.spacing.sm },
  lessonItemCompleted: { backgroundColor: Colors.success[50], borderLeftColor: Colors.success[500] },
  lessonInfo: { flex: 1 },
  lessonTitle: { fontFamily: 'Nunito-SemiBold', fontSize: 14, color: Colors.neutral[800], marginBottom: 2 },
  lessonTitleSmall: { fontSize: 12 },
  lessonTitleCompleted: { color: Colors.success[700] },
  lessonMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lessonTime: { fontFamily: 'Nunito-Regular', fontSize: 12, color: Colors.neutral[500] },
  lessonTimeSmall: { fontSize: 10 },
  rewardPreview: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.warning[100], paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  rewardPreviewSmall: { paddingHorizontal: 4, paddingVertical: 1, gap: 2 },
  rewardPreviewText: { fontFamily: 'Nunito-Bold', fontSize: 10, color: Colors.warning[700] },
  rewardPreviewTextSmall: { fontSize: 8 },
  wlcPreviewText: { fontFamily: 'Nunito-Bold', fontSize: 10, color: Colors.primary[600] },
  multiplierBadge: { backgroundColor: Colors.error[500], paddingHorizontal: 4, paddingVertical: 1, borderRadius: 6 },
  multiplierBadgeSmall: { paddingHorizontal: 2, paddingVertical: 0.5 },
  multiplierText: { fontFamily: 'Nunito-Bold', fontSize: 8, color: Colors.card },
  multiplierTextSmall: { fontSize: 6 },

  rewardsContainer: { backgroundColor: Colors.primary[50], borderRadius: Layout.borderRadius.sm, padding: Layout.spacing.sm },
  rewardsContainerSmall: { padding: Layout.spacing.xs },
  rewardsTitle: { fontFamily: 'Nunito-Bold', fontSize: 12, color: Colors.primary[700], marginBottom: Layout.spacing.sm },
  rewardsTitleSmall: { fontSize: 10, marginBottom: Layout.spacing.xs },
  rewardsGrid: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Layout.spacing.xs },
  rewardsGridSmall: { marginBottom: Layout.spacing.xs / 2 },
  rewardItem: { alignItems: 'center', gap: 2 },
  rewardIcon: { fontSize: 16 },
  rewardIconSmall: { fontSize: 14 },
  rewardValue: { fontFamily: 'Nunito-Bold', fontSize: 12, color: Colors.primary[700] },
  rewardValueSmall: { fontSize: 10 },
  rewardLabel: { fontFamily: 'Nunito-Regular', fontSize: 8, color: Colors.primary[600] },
  rewardLabelSmall: { fontSize: 6 },

  challengeCard: { backgroundColor: Colors.card, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.lg, marginBottom: Layout.spacing.md, borderWidth: 1, borderColor: Colors.border, ...Layout.shadows.small },
  challengeCardSmall: { padding: Layout.spacing.md, marginBottom: Layout.spacing.sm },
  challengeCardCompleted: { backgroundColor: Colors.success[50], borderColor: Colors.success[200], borderWidth: 1 },
  challengeHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Layout.spacing.md },
  challengeEmoji: { fontSize: 32, marginRight: Layout.spacing.md },
  challengeEmojiSmall: { fontSize: 24, marginRight: Layout.spacing.sm },
  challengeInfo: { flex: 1 },
  challengeTitle: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.neutral[800], marginBottom: 2 },
  challengeTitleSmall: { fontSize: 14 },
  challengeDescription: { fontFamily: 'Nunito-Regular', fontSize: 14, color: Colors.neutral[600] },
  challengeDescriptionSmall: { fontSize: 12 },
  challengeReward: { backgroundColor: Colors.primary[50], borderRadius: Layout.borderRadius.sm, padding: Layout.spacing.sm },
  challengeRewardSmall: { padding: Layout.spacing.xs },
  challengeRewardGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  challengeRewardItem: { alignItems: 'center', gap: 2 },
  challengeRewardValue: { fontFamily: 'Nunito-Bold', fontSize: 12, color: Colors.primary[700] },
  challengeRewardValueSmall: { fontSize: 10 },
  challengeRewardLabel: { fontFamily: 'Nunito-Regular', fontSize: 8, color: Colors.primary[600] },
  challengeRewardLabelSmall: { fontSize: 6 },
  multiplierValue: { color: Colors.error[600] },

  progressSection: { gap: Layout.spacing.lg },
  progressSectionSmall: { gap: Layout.spacing.md },
  progressCard: { backgroundColor: Colors.card, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.lg, borderWidth: 1, borderColor: Colors.border, ...Layout.shadows.small },
  progressCardSmall: { padding: Layout.spacing.md },
  progressCardTitle: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.neutral[800], marginBottom: Layout.spacing.md },
  progressCardTitleSmall: { fontSize: 14, marginBottom: Layout.spacing.sm },
  categoryProgress: { backgroundColor: Colors.card, borderRadius: Layout.borderRadius.md, padding: Layout.spacing.md, ...Layout.shadows.small },
  categoryProgressSmall: { padding: Layout.spacing.sm },
  categoryTitle: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.neutral[700], marginBottom: Layout.spacing.sm },
  categoryTitleSmall: { fontSize: 12, marginBottom: Layout.spacing.xs },

  wlcSummaryCard: { backgroundColor: Colors.primary[50], borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.lg, borderWidth: 1, borderColor: Colors.primary[200] },
  wlcSummaryRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 8 },
  wlcSummaryItem: { alignItems: 'center', gap: 4 },
  wlcSummaryValue: { fontFamily: 'Nunito-Bold', fontSize: 22, color: Colors.primary[700] },
  wlcSummaryLabel: { fontFamily: 'Nunito-Regular', fontSize: 11, color: Colors.primary[500] },
  wlcSummaryDivider: { width: 1, height: 40, backgroundColor: Colors.primary[200] },

  exchangeModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.spacing.lg,
    backgroundColor: 'rgba(12, 10, 22, 0.72)',
  },
  exchangeModalCard: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    padding: Layout.spacing.xl,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.large,
  },
  exchangeModalCardSmall: { padding: Layout.spacing.lg },
  exchangeModalIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.warning[100],
    marginBottom: Layout.spacing.md,
  },
  exchangeModalTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 24,
    color: Colors.text,
    marginBottom: Layout.spacing.sm,
  },
  exchangeModalTitleSmall: { fontSize: 20 },
  exchangeModalDescription: {
    fontFamily: 'Nunito-Regular',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: Colors.neutral[600],
  },
  exchangeRate: {
    marginTop: Layout.spacing.md,
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.primary[50],
  },
  exchangeRateText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 13,
    color: Colors.primary[700],
  },
  exchangeModalActions: {
    width: '100%',
    flexDirection: 'row',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.lg,
  },
  exchangeCancelButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.background,
  },
  exchangeCancelText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.neutral[700],
  },
  exchangeConfirmButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.primary[600],
  },
  exchangeConfirmText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: '#fff',
  },
});
