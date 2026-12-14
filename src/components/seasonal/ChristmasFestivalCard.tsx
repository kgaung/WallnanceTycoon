import React, { useEffect, useRef } from 'react';
import {
  Animated,
  TouchableOpacity,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Check, Gift, Music2, Sparkles } from 'lucide-react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import {
  useChristmasEvent,
  WINTER_EVENT_COIN_REWARD,
  WINTER_EVENT_ORNAMENTS_REQUIRED,
} from '@/src/hooks/useChristmasEvent';
import { DailyChallenge } from '@/src/types/game';

const HOLIDAY_CHALLENGES = [
  {
    id: 'sleigh-trades',
    dailyId: 'challenge_trades',
    title: 'Fill the sleigh',
    description: 'Complete 3 trades today',
    emoji: '🎁',
  },
  {
    id: 'shiny-deal',
    dailyId: 'challenge_profit',
    title: 'Find a shiny deal',
    description: 'Make a profitable trade',
    emoji: '🪙',
  },
  {
    id: 'fireside-lesson',
    dailyId: 'challenge_lesson',
    title: 'Learn by the fire',
    description: 'Complete one lesson today',
    emoji: '📚',
  },
] as const;

interface ChristmasFestivalCardProps {
  dailyChallenges: DailyChallenge[];
  challengesLoading: boolean;
  financesLoading: boolean;
  creditRewardCurrencies: (
    coins: number,
    wlc: number,
    idempotencyKey?: string
  ) => Promise<void>;
}

function getTodayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function ChristmasFestivalCard({
  dailyChallenges,
  challengesLoading,
  financesLoading,
  creditRewardCurrencies,
}: ChristmasFestivalCardProps) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 480;
  const giftBounce = useRef(new Animated.Value(0)).current;
  const {
    progress,
    isLoading,
    isClaiming,
    error,
    claimOrnament,
    claimGift,
  } = useChristmasEvent();
  const todayClaims = progress.claimedChallenges[getTodayKey(new Date())] ?? [];
  const canClaimGift =
    progress.ornaments >= WINTER_EVENT_ORNAMENTS_REQUIRED && !progress.giftClaimed;

  useEffect(() => {
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(giftBounce, { toValue: 1, duration: 850, useNativeDriver: true }),
        Animated.timing(giftBounce, { toValue: 0, duration: 850, useNativeDriver: true }),
      ])
    );
    bounce.start();
    return () => bounce.stop();
  }, [giftBounce]);

  return (
    <View style={[styles.card, isSmallScreen && styles.cardSmall]}>
      <View style={styles.header}>
        <View style={styles.titleIcon}>
          <Animated.Text
            accessibilityElementsHidden
            style={[
              styles.animatedGift,
              {
                transform: [
                  { translateY: giftBounce.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
                ],
              },
            ]}
          >
            🎁
          </Animated.Text>
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>DECEMBER SEASONAL EVENT</Text>
          <Text style={styles.title}>Mochi's Winter Market</Text>
          <Text style={styles.subtitle}>
            Claim 1 ornament for each completed daily mission. Collect 5 ornaments to unlock the winter gift.
          </Text>
        </View>
        <View style={styles.ornamentPill}>
          <Text style={styles.ornamentEmoji}>🎄</Text>
          <Text style={styles.ornamentCount}>{progress.ornaments}</Text>
        </View>
      </View>

      <View style={styles.musicNote}>
        <Music2 size={15} color={Colors.primary[700]} />
        <Text style={styles.musicNoteText}>
          Two soft holiday loops follow your Music setting, including Mochi's original theme.
        </Text>
      </View>

      <View style={styles.challengeList}>
        {HOLIDAY_CHALLENGES.map((holidayChallenge) => {
          const dailyChallenge = dailyChallenges.find(
            (challenge) => challenge.id === holidayChallenge.dailyId
          );
          const target = dailyChallenge?.target ?? 1;
          const challengeProgress = Math.min(dailyChallenge?.progress ?? 0, target);
          const isClaimed = todayClaims.includes(holidayChallenge.id);
          const isComplete = dailyChallenge?.completed ?? false;
          const progressRatio = target > 0 ? challengeProgress / target : 0;

          return (
            <View key={holidayChallenge.id} style={styles.challengeRow}>
              <View style={styles.challengeIcon}>
                <Text style={styles.challengeEmoji}>{holidayChallenge.emoji}</Text>
              </View>
              <View style={styles.challengeCopy}>
                <Text style={styles.challengeTitle}>{holidayChallenge.title}</Text>
                <Text style={styles.challengeDescription}>{holidayChallenge.description}</Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressRatio * 100}%` },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.challengeAction}>
                <Text style={styles.progressText}>
                  {challengeProgress}/{target}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isClaimed
                      ? `${holidayChallenge.title}, ornament claimed today`
                    : `Claim 1 ornament for ${holidayChallenge.title}`
                  }
                  disabled={
                    !isComplete ||
                    isClaimed ||
                    isLoading ||
                    isClaiming ||
                    challengesLoading
                  }
                  onPress={() => void claimOrnament(holidayChallenge.id)}
                  style={[
                    styles.claimButton,
                    (!isComplete || isClaimed || isLoading || isClaiming || challengesLoading) &&
                      styles.claimButtonDisabled,
                  ]}
                >
                  {isClaimed ? (
                    <Check size={14} color={Colors.success[700]} />
                  ) : (
                    <Text style={styles.claimButtonText}>Claim +1</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>

      <View style={[styles.giftRow, isSmallScreen && styles.giftRowSmall]}>
        <View style={styles.giftIcon}>
          {progress.giftClaimed ? (
            <Sparkles size={20} color={Colors.success[700]} />
          ) : (
            <Gift size={20} color={Colors.accent[700]} />
          )}
        </View>
        <View style={styles.giftCopy}>
          <Text style={styles.giftTitle}>
            {progress.giftClaimed ? "Mochi's Winter Helper badge" : 'A gift from Mochi'}
          </Text>
          <Text style={styles.giftDescription}>
            {progress.giftClaimed
              ? 'Badge unlocked! Your 2,500 coin gift is in your wallet.'
              : `${WINTER_EVENT_ORNAMENTS_REQUIRED} ornaments unlock a festive badge and ${WINTER_EVENT_COIN_REWARD.toLocaleString()} coins.`}
          </Text>
        </View>
        {!progress.giftClaimed && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Claim Winter Helper badge and 2500 coins"
            disabled={!canClaimGift || isLoading || isClaiming || financesLoading}
            onPress={() => void claimGift(creditRewardCurrencies)}
            style={[
              styles.giftButton,
              (!canClaimGift || isLoading || isClaiming || financesLoading) &&
                styles.giftButtonDisabled,
              isSmallScreen && styles.giftButtonSmall,
            ]}
          >
            <Text style={styles.giftButtonText}>
              {isClaiming ? 'Unwrapping...' : canClaimGift ? 'Unwrap gift' : '5 ornaments'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  card: {
    padding: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.success[300],
    backgroundColor: Colors.card,
    ...Layout.shadows.small,
  },
  cardSmall: { padding: Layout.spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm },
  titleIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.primary[50],
  },
  animatedGift: { fontSize: 22 },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: {
    color: Colors.success[700],
    fontFamily: 'Nunito-Bold',
    fontSize: 9,
    letterSpacing: 0.8,
  },
  title: { marginTop: 2, color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 17 },
  subtitle: {
    marginTop: 3,
    color: Colors.textSecondary,
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    lineHeight: 16,
  },
  ornamentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.success[50],
  },
  ornamentEmoji: { fontSize: 15 },
  ornamentCount: { color: Colors.success[800], fontFamily: 'Nunito-Bold', fontSize: 14 },
  musicNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: Layout.spacing.md,
    padding: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.primary[50],
  },
  musicNoteText: {
    flex: 1,
    color: Colors.primary[800],
    fontFamily: 'Nunito-SemiBold',
    fontSize: 11,
  },
  challengeList: { gap: Layout.spacing.sm, marginTop: Layout.spacing.md },
  challengeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    padding: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.background,
  },
  challengeIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Colors.card,
  },
  challengeEmoji: { fontSize: 17 },
  challengeCopy: { flex: 1, minWidth: 0 },
  challengeTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 12 },
  challengeDescription: {
    marginTop: 1,
    color: Colors.textSecondary,
    fontFamily: 'Nunito-Regular',
    fontSize: 10,
  },
  progressTrack: {
    height: 4,
    overflow: 'hidden',
    marginTop: 5,
    borderRadius: 3,
    backgroundColor: Colors.neutral[200],
  },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: Colors.success[500] },
  challengeAction: { alignItems: 'center', gap: 4 },
  progressText: { color: Colors.textSecondary, fontFamily: 'Nunito-Bold', fontSize: 10 },
  claimButton: {
    minWidth: 34,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.success[100],
  },
  claimButtonDisabled: { opacity: 0.55 },
  claimButtonText: { color: Colors.success[800], fontFamily: 'Nunito-Bold', fontSize: 11 },
  giftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.md,
    padding: Layout.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.accent[200],
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.accent[50],
  },
  giftRowSmall: { flexWrap: 'wrap' },
  giftIcon: { width: 34, alignItems: 'center' },
  giftCopy: { flex: 1, minWidth: 0 },
  giftTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 12 },
  giftDescription: {
    marginTop: 2,
    color: Colors.textSecondary,
    fontFamily: 'Nunito-Regular',
    fontSize: 10,
    lineHeight: 15,
  },
  giftButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Layout.spacing.md,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.primary[600],
  },
  giftButtonSmall: { alignSelf: 'flex-start', marginLeft: 42 },
  giftButtonDisabled: { opacity: 0.5 },
  giftButtonText: { color: Colors.card, fontFamily: 'Nunito-Bold', fontSize: 11 },
  errorText: {
    marginTop: Layout.spacing.sm,
    color: Colors.error[700],
    fontFamily: 'Nunito-SemiBold',
    fontSize: 11,
  },
});
