import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Text from '@/src/components/LocalizedText';
import {
  Calendar,
  CheckCircle,
  Clock,
  Coins,
  Gift,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { useGameEvents } from '@/src/hooks/useGameEvents';
import { useLearningSystem } from '@/src/hooks/useLearningSystem';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import ChristmasFestivalCard from '@/src/components/seasonal/ChristmasFestivalCard';
import ChristmasSnowfall from '@/src/components/seasonal/ChristmasSnowfall';
import { isChristmasSeason } from '@/src/constants/seasonal';
import { DailyChallenge, GameEvent } from '@/src/types/game';
import MochiAccent from '@/src/components/branding/MochiAccent';

type EventsTab = 'active' | 'upcoming' | 'challenges';

const formatDuration = (milliseconds: number): string => {
  if (milliseconds <= 0) return 'Ended';

  const totalMinutes = Math.floor(milliseconds / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(minutes, 1)}m`;
};

const getEventAccent = (type: GameEvent['type'], colors: typeof BaseColors) => {
  switch (type) {
    case 'market_crash':
      return colors.error[500];
    case 'bull_run':
      return colors.success[500];
    case 'special_offer':
      return colors.accent[500];
    case 'challenge':
      return colors.warning[500];
    default:
      return colors.primary[500];
  }
};

export default function EventsScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;
  const { events, activeEvents } = useGameEvents();
  const { dailyChallenges, isLoading } = useLearningSystem();
  const { creditRewardCurrencies, isLoading: financesLoading } = usePlayerFinances();
  const [selectedTab, setSelectedTab] = useState<EventsTab>('active');
  const [now, setNow] = useState(Date.now());
  const christmasIsActive = isChristmasSeason(new Date(now));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const upcomingEvents = events.filter(
    (event) => !event.isActive && event.startTime.getTime() > now
  );
  const completedChallenges = dailyChallenges.filter((challenge) => challenge.completed).length;
  const challengeProgress = dailyChallenges.length > 0
    ? Math.round((completedChallenges / dailyChallenges.length) * 100)
    : 0;

  const EventCard = ({ event, upcoming = false }: { event: GameEvent; upcoming?: boolean }) => {
    const accent = getEventAccent(event.type, Colors);
    const timeLabel = upcoming
      ? `Starts in ${formatDuration(event.startTime.getTime() - now)}`
      : `${formatDuration(event.endTime.getTime() - now)} left`;
    const effects = [
      ...(event.effects.coinMultipliers
        ? Object.entries(event.effects.coinMultipliers).map(
            ([name, multiplier]) => `${name} ${multiplier < 1 ? 'discount' : 'boost'}`
          )
        : []),
      ...(event.effects.tradingFeeDiscount
        ? [`${Math.round(event.effects.tradingFeeDiscount * 100)}% lower fees`]
        : []),
      ...(event.effects.bonusRewards
        ? [`${event.effects.bonusRewards}x reward points`]
        : []),
    ];

    return (
      <View style={[styles.eventCard, isSmallScreen && styles.eventCardSmall]}>
        <View style={[styles.eventAccent, { backgroundColor: accent }]} />
        <View style={styles.eventCardContent}>
          <View style={styles.eventTopline}>
            <View style={styles.eventTypePill}>
              <Text style={[styles.eventTypeText, { color: accent }]}>
                {upcoming ? 'UP NEXT' : 'LIVE EVENT'}
              </Text>
            </View>
            <View style={styles.eventTimer}>
              <Clock size={14} color={Colors.neutral[500]} />
              <Text style={styles.eventTimerText}>{timeLabel}</Text>
            </View>
          </View>

          <View style={styles.eventTitleRow}>
            <Text style={styles.eventEmoji}>{event.emoji}</Text>
            <View style={styles.eventTitleBlock}>
              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.eventDescription}>{event.description}</Text>
            </View>
          </View>

          {effects.length > 0 && (
            <View style={styles.eventEffects}>
              {effects.map((effect) => (
                <View key={effect} style={styles.effectPill}>
                  <Zap size={12} color={accent} />
                  <Text style={styles.effectText}>{effect}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  const ChallengeCard = ({ challenge }: { challenge: DailyChallenge }) => {
    const progress = challenge.target > 0
      ? Math.min(challenge.progress / challenge.target, 1)
      : 0;
    const pointsReward = Math.floor(
      challenge.reward.points * (challenge.reward.multiplier ?? 1)
    );
    const coinsReward = Math.floor(
      challenge.reward.coins * (challenge.reward.multiplier ?? 1)
    );

    return (
      <View style={[
        styles.challengeCard,
        challenge.completed && styles.challengeCardCompleted,
        isSmallScreen && styles.challengeCardSmall,
      ]}>
        <View style={styles.challengeTopline}>
          <View style={styles.challengeIconWrap}>
            <Text style={styles.challengeEmoji}>{challenge.emoji}</Text>
          </View>
          <View style={styles.challengeTitleBlock}>
            <Text style={styles.challengeTitle}>{challenge.title}</Text>
            <Text style={styles.challengeDescription}>{challenge.description}</Text>
          </View>
          {challenge.completed ? (
            <View style={styles.completeBadge}>
              <CheckCircle size={16} color={Colors.success[600]} />
              <Text style={styles.completeBadgeText}>DONE</Text>
            </View>
          ) : (
            <Text style={styles.challengeProgressText}>
              {challenge.progress}/{challenge.target}
            </Text>
          )}
        </View>

        <View style={styles.challengeProgressTrack}>
          <View style={[styles.challengeProgressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.challengeFooter}>
          <View style={styles.challengeRewards}>
            <View style={styles.rewardChip}>
              <Text style={styles.rewardStar}>★</Text>
              <Text style={styles.rewardChipText}>{pointsReward.toLocaleString()} pts</Text>
            </View>
            <View style={styles.rewardChip}>
              <Coins size={13} color={Colors.warning[600]} />
              <Text style={styles.rewardChipText}>{coinsReward.toLocaleString()}</Text>
            </View>
          </View>
          <Text style={[
            styles.challengeStatus,
            challenge.completed && styles.challengeStatusCompleted,
          ]}>
            {challenge.completed ? 'Reward earned' : 'In progress'}
          </Text>
        </View>
      </View>
    );
  };

  const tabs: { id: EventsTab; label: string; count: number; Icon: typeof Zap }[] = [
    { id: 'active', label: 'Live', count: activeEvents.length, Icon: Zap },
    { id: 'upcoming', label: 'Upcoming', count: upcomingEvents.length, Icon: Calendar },
    { id: 'challenges', label: 'Challenges', count: dailyChallenges.length, Icon: Target },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.pageHeader, isSmallScreen && styles.pageHeaderSmall]}>
          <View style={styles.headerEyebrow}>
            <TrendingUp size={14} color={Colors.primary[600]} />
            <Text style={styles.eyebrowText}>TYCOON LEAGUE</Text>
          </View>
          <View style={styles.titleRow}>
            <Text style={[styles.title, isSmallScreen && styles.titleSmall]}>Events & Challenges</Text>
            <MochiAccent size={isSmallScreen ? 34 : 42} />
          </View>
          <Text style={styles.subtitle}>
            Trade the market. Complete your missions. Build your empire.
          </Text>

          <View style={styles.seasonStats}>
            <View style={styles.seasonStat}>
              <Text style={styles.seasonStatValue}>{activeEvents.length}</Text>
              <Text style={styles.seasonStatLabel}>Live events</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.seasonStat}>
              <Text style={styles.seasonStatValue}>{completedChallenges}/{dailyChallenges.length}</Text>
              <Text style={styles.seasonStatLabel}>Missions done</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.seasonStat}>
              <Text style={styles.seasonStatValue}>{challengeProgress}%</Text>
              <Text style={styles.seasonStatLabel}>Daily progress</Text>
            </View>
          </View>
        </View>

        {christmasIsActive && (
          <View style={styles.christmasCardWrap}>
            <ChristmasFestivalCard
              dailyChallenges={dailyChallenges}
              challengesLoading={isLoading}
              financesLoading={financesLoading}
              creditRewardCurrencies={creditRewardCurrencies}
            />
          </View>
        )}

        <View style={styles.tabBar}>
          {tabs.map(({ id, label, count, Icon }) => {
            const selected = selectedTab === id;
            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.tab, selected && styles.tabSelected]}
                onPress={() => setSelectedTab(id)}
              >
                <Icon size={16} color={selected ? Colors.primary[600] : Colors.neutral[500]} />
                <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>
                  {label}
                </Text>
                <Text style={[styles.tabCount, selected && styles.tabCountSelected]}>
                  {count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedTab === 'active' && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionHeadingIcon}>
                <Zap size={17} color={Colors.warning[600]} />
              </View>
              <View>
                <Text style={styles.sectionTitle}>Live on the market</Text>
                <Text style={styles.sectionSubtitle}>Active boosts affect your trades now</Text>
              </View>
            </View>
            {activeEvents.length > 0 ? (
              activeEvents.map((event) => <EventCard key={event.id} event={event} />)
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>🌙</Text>
                <Text style={styles.emptyTitle}>The market is quiet</Text>
                <Text style={styles.emptyDescription}>
                  No live events right now. Check the upcoming board for the next opportunity.
                </Text>
              </View>
            )}
          </View>
        )}

        {selectedTab === 'upcoming' && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionHeadingIcon}>
                <Calendar size={17} color={Colors.primary[600]} />
              </View>
              <View>
                <Text style={styles.sectionTitle}>Coming up</Text>
                <Text style={styles.sectionSubtitle}>Plan your next move before the event starts</Text>
              </View>
            </View>
            {upcomingEvents.length > 0 ? (
              upcomingEvents
                .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
                .map((event) => <EventCard key={event.id} event={event} upcoming />)
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>📅</Text>
                <Text style={styles.emptyTitle}>No events scheduled</Text>
                <Text style={styles.emptyDescription}>
                  The event board will refresh when the current schedule wraps up.
                </Text>
              </View>
            )}
          </View>
        )}

        {selectedTab === 'challenges' && (
          <View style={styles.section}>
            <View style={styles.challengeHero}>
              <View style={styles.challengeHeroIcon}>
                <Target size={22} color={Colors.warning[600]} />
              </View>
              <View style={styles.challengeHeroCopy}>
                <Text style={styles.challengeHeroTitle}>Daily mission board</Text>
                <Text style={styles.challengeHeroSubtitle}>
                  {isLoading
                    ? 'Loading your progress…'
                    : `${completedChallenges} of ${dailyChallenges.length} missions complete`}
                </Text>
              </View>
              <Gift size={22} color={Colors.primary[500]} />
            </View>
            {dailyChallenges.length > 0 ? (
              dailyChallenges.map((challenge) => (
                <ChallengeCard key={challenge.id} challenge={challenge} />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Missions are loading</Text>
                <Text style={styles.emptyDescription}>Your daily objectives will appear shortly.</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
      {christmasIsActive && <ChristmasSnowfall />}
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollView: { flex: 1 },
  contentContainer: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.xxl,
  },
  pageHeader: {
    marginTop: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
    padding: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.medium,
  },
  christmasCardWrap: { marginBottom: Layout.spacing.lg },
  pageHeaderSmall: { padding: Layout.spacing.md, marginTop: Layout.spacing.sm },
  headerEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  eyebrowText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.primary[600],
  },
  title: { fontFamily: 'Nunito-Bold', fontSize: 30, color: Colors.text },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Layout.spacing.sm },
  titleSmall: { fontSize: 24 },
  subtitle: {
    marginTop: 4,
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.neutral[600],
  },
  seasonStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  seasonStat: { flex: 1, alignItems: 'center' },
  seasonStatValue: { fontFamily: 'Nunito-Bold', fontSize: 18, color: Colors.text },
  seasonStatLabel: { marginTop: 2, fontFamily: 'Nunito-Regular', fontSize: 10, color: Colors.neutral[500] },
  statDivider: { width: 1, height: 28, backgroundColor: Colors.border },
  tabBar: {
    flexDirection: 'row',
    gap: 5,
    padding: 5,
    marginBottom: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 5,
    borderRadius: Layout.borderRadius.md,
  },
  tabSelected: { backgroundColor: Colors.primary[50] },
  tabLabel: { fontFamily: 'Nunito-SemiBold', fontSize: 12, color: Colors.neutral[500] },
  tabLabelSelected: { color: Colors.primary[700] },
  tabCount: { fontFamily: 'Nunito-Bold', fontSize: 10, color: Colors.neutral[500] },
  tabCountSelected: { color: Colors.primary[600] },
  section: { gap: Layout.spacing.md },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginBottom: 2,
  },
  sectionHeadingIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.primary[50],
  },
  sectionTitle: { fontFamily: 'Nunito-Bold', fontSize: 18, color: Colors.text },
  sectionSubtitle: { marginTop: 1, fontFamily: 'Nunito-Regular', fontSize: 11, color: Colors.neutral[500] },
  eventCard: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.small,
  },
  eventCardSmall: { borderRadius: Layout.borderRadius.md },
  eventAccent: { width: 5 },
  eventCardContent: { flex: 1, padding: Layout.spacing.lg },
  eventTopline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  eventTypePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: Colors.background,
  },
  eventTypeText: { fontFamily: 'Nunito-Bold', fontSize: 9, letterSpacing: 0.6 },
  eventTimer: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  eventTimerText: { fontFamily: 'Nunito-SemiBold', fontSize: 11, color: Colors.neutral[500] },
  eventTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Layout.spacing.sm },
  eventEmoji: { fontSize: 27 },
  eventTitleBlock: { flex: 1 },
  eventTitle: { fontFamily: 'Nunito-Bold', fontSize: 18, color: Colors.text },
  eventDescription: {
    marginTop: 4,
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.neutral[600],
  },
  eventEffects: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: Layout.spacing.md },
  effectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  effectText: { fontFamily: 'Nunito-SemiBold', fontSize: 10, color: Colors.neutral[700] },
  challengeHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.primary[50],
    borderWidth: 1,
    borderColor: Colors.primary[200],
  },
  challengeHeroIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.card,
  },
  challengeHeroCopy: { flex: 1 },
  challengeHeroTitle: { fontFamily: 'Nunito-Bold', fontSize: 15, color: Colors.primary[800] },
  challengeHeroSubtitle: { marginTop: 2, fontFamily: 'Nunito-Regular', fontSize: 11, color: Colors.primary[600] },
  challengeCard: {
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.small,
  },
  challengeCardSmall: { padding: Layout.spacing.sm },
  challengeCardCompleted: { borderColor: Colors.success[300] },
  challengeTopline: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm },
  challengeIconWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.background,
  },
  challengeEmoji: { fontSize: 23 },
  challengeTitleBlock: { flex: 1 },
  challengeTitle: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.text },
  challengeDescription: {
    marginTop: 2,
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.neutral[500],
  },
  challengeProgressText: { fontFamily: 'Nunito-Bold', fontSize: 12, color: Colors.primary[600] },
  completeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: Colors.success[50],
  },
  completeBadgeText: { fontFamily: 'Nunito-Bold', fontSize: 8, color: Colors.success[700] },
  challengeProgressTrack: {
    height: 7,
    overflow: 'hidden',
    marginTop: Layout.spacing.md,
    borderRadius: 5,
    backgroundColor: Colors.neutral[200],
  },
  challengeProgressFill: { height: '100%', borderRadius: 5, backgroundColor: Colors.primary[500] },
  challengeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.md,
  },
  challengeRewards: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.warning[50],
  },
  rewardStar: { fontSize: 11, color: Colors.warning[600] },
  rewardChipText: { fontFamily: 'Nunito-Bold', fontSize: 10, color: Colors.neutral[700] },
  challengeStatus: { fontFamily: 'Nunito-SemiBold', fontSize: 10, color: Colors.neutral[500] },
  challengeStatusCompleted: { color: Colors.success[700] },
  emptyCard: {
    alignItems: 'center',
    padding: Layout.spacing.xl,
    borderRadius: Layout.borderRadius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyEmoji: { fontSize: 32, marginBottom: Layout.spacing.sm },
  emptyTitle: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.text },
  emptyDescription: {
    maxWidth: 340,
    marginTop: 5,
    textAlign: 'center',
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.neutral[500],
  },
});
