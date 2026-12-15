import React, { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useThemeColors } from '@/src/hooks/settings/useThemeColors';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useMarketPrices } from '../../src/hooks/market/useMarketPrices';
import { useCompanyName } from '../../src/hooks/useCompanyName';
import { useMarketNews } from '../../src/hooks/market/useMarketNews';
import ChristmasSnowfall from '@/src/components/seasonal/ChristmasSnowfall';
import { ChartNoAxesCombined, Coins, GraduationCap, Trophy } from 'lucide-react-native';
import { isChristmasSeason } from '@/src/constants/seasonal';

function formatMoney(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function topItems<T>(items: T[], score: (item: T) => number, count = 3): T[] {
  return [...items].sort((a, b) => score(b) - score(a)).slice(0, count);
}

export default function HomeScreen() {
  const Colors = useThemeColors();
  const { width } = useWindowDimensions();
  const { balance, portfolio, playerStats, getEquityValue } = usePlayerFinances();
  const { companyName } = useCompanyName();
  const tokens = useMarketPrices();
  const { news } = useMarketNews();
  const isCompact = width < 420;
  const homeFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(homeFloat, { toValue: 1, duration: 2100, useNativeDriver: true }),
        Animated.timing(homeFloat, { toValue: 0, duration: 2100, useNativeDriver: true }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [homeFloat]);

  const investedValue = getEquityValue();
  const empireValue = balance + investedValue;
  const trending = topItems(tokens, (item) => item.change);
  const latestNews = news[0];
  const playerName = companyName?.trim() || 'Little Tycoon';

  const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.background },
    scrollView: { flex: 1 },
    content: {
      width: '100%',
      maxWidth: 1120,
      alignSelf: 'center',
      paddingHorizontal: isCompact ? 16 : 24,
      paddingTop: 16,
      paddingBottom: 28,
    },
    header: { marginBottom: 20 },
    eyebrow: {
      color: Colors.secondary[700],
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.4,
      marginBottom: 8,
      textTransform: 'uppercase',
    },
    welcomeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { color: Colors.text, fontSize: isCompact ? 25 : 30, fontWeight: '800' },
    subtitle: { color: Colors.textSecondary, fontSize: 14, marginTop: 5 },
    welcomeBadge: {
      width: 54,
      height: 54,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.secondary[100],
      marginLeft: 12,
    },
    welcomeEmoji: { fontSize: 27 },
    hero: {
      padding: isCompact ? 20 : 26,
      borderRadius: 28,
      backgroundColor: Colors.primary[50],
      borderColor: Colors.primary[200],
      borderWidth: 1,
      marginBottom: 22,
    },
    heroTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    heroLabel: {
      color: Colors.primary[700],
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.3,
      marginBottom: 8,
    },
    heroValue: { color: Colors.text, fontSize: isCompact ? 32 : 39, fontWeight: '900' },
    homeEmoji: { fontSize: 30, marginLeft: 12 },
    heroDivider: { height: 1, backgroundColor: Colors.primary[200], marginVertical: 18 },
    heroBottom: {
      flexDirection: isCompact ? 'column' : 'row',
      alignItems: isCompact ? 'stretch' : 'center',
      justifyContent: 'space-between',
      gap: 14,
    },
    heroMetrics: { flexDirection: 'row', gap: 26 },
    heroMetricLabel: { color: Colors.textSecondary, fontSize: 12, marginBottom: 4 },
    heroMetricValue: { color: Colors.text, fontSize: 15, fontWeight: '800' },
    heroButton: {
      minHeight: 44,
      paddingHorizontal: 18,
      borderRadius: 15,
      backgroundColor: Colors.accent[300],
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: isCompact ? 'flex-start' : 'auto',
    },
    heroButtonText: { color: Colors.text, fontWeight: '800', fontSize: 13 },
    section: { marginBottom: 22 },
    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitle: { color: Colors.text, fontSize: 19, fontWeight: '800' },
    sectionCaption: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    statCard: {
      flexGrow: 1,
      flexBasis: isCompact ? '30%' : 0,
      minWidth: 0,
      padding: isCompact ? 12 : 15,
      borderRadius: 20,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    statEmoji: { fontSize: 20, marginBottom: 10 },
    statLabel: { color: Colors.textSecondary, fontSize: isCompact ? 11 : 12, marginBottom: 5 },
    statValue: { color: Colors.text, fontSize: isCompact ? 15 : 17, fontWeight: '800' },
    newsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderRadius: 20,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    newsEmoji: { fontSize: 25, marginRight: 13 },
    newsCopy: { flex: 1 },
    newsLabel: {
      color: Colors.secondary[700],
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 5,
    },
    newsHeadline: { color: Colors.text, fontSize: 14, fontWeight: '700', lineHeight: 20 },
    newsArrow: { color: Colors.primary[600], fontSize: 23, fontWeight: '700', marginLeft: 8 },
    trendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    trendCard: {
      flexGrow: 1,
      flexBasis: isCompact ? '100%' : '30%',
      padding: 15,
      borderRadius: 18,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    trendHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    trendName: { color: Colors.text, fontSize: 14, fontWeight: '800' },
    trendPrice: { color: Colors.text, fontSize: 18, fontWeight: '900', marginTop: 12 },
    trendChange: { fontSize: 12, fontWeight: '800', marginTop: 4 },
    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    actionCard: {
      flexGrow: 1,
      flexBasis: isCompact ? '45%' : '22%',
      minHeight: 96,
      padding: 15,
      borderRadius: 20,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.border,
      justifyContent: 'space-between',
    },
    actionIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: Colors.primary[50], alignItems: 'center', justifyContent: 'center' },
    actionLabel: { color: Colors.text, fontSize: 13, fontWeight: '800', marginTop: 11 },
  });

  const actions = [
    { title: 'Explore market', Icon: Coins, route: '/market' as const },
    { title: 'View assets', Icon: ChartNoAxesCombined, route: '/portfolio' as const },
    { title: 'Learn & earn', Icon: GraduationCap, route: '/LearnAndEarn' as const },
    { title: 'Challenges', Icon: Trophy, route: '/events' as const },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>WALLNANCE TYCOON</Text>
        <View style={styles.welcomeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Welcome back, {playerName}!</Text>
            <Text style={styles.subtitle}>Your little corner of the market is ready.</Text>
          </View>
          <View style={styles.welcomeBadge}><Text style={styles.welcomeEmoji}>🌿</Text></View>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroLabel}>YOUR EMPIRE VALUE</Text>
            <Text style={styles.heroValue}>{formatMoney(empireValue)}</Text>
          </View>
          <Animated.View
            style={{
              transform: [{
                translateY: homeFloat.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -7],
                }),
              }],
            }}
          >
            <Text style={styles.homeEmoji}>🏡</Text>
          </Animated.View>
        </View>
        <View style={styles.heroDivider} />
        <View style={styles.heroBottom}>
          <View style={styles.heroMetrics}>
            <View>
              <Text style={styles.heroMetricLabel}>Available cash</Text>
              <Text style={styles.heroMetricValue}>{formatMoney(balance)}</Text>
            </View>
            <View>
              <Text style={styles.heroMetricLabel}>In your assets</Text>
              <Text style={styles.heroMetricValue}>{formatMoney(investedValue)}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.heroButton} onPress={() => router.push('/portfolio')} activeOpacity={0.8}>
            <Text style={styles.heroButtonText}>See your assets  →</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Your progress</Text>
            <Text style={styles.sectionCaption}>Small steps build a thriving empire.</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>💰</Text>
            <Text style={styles.statLabel}>Available cash</Text>
            <Text style={styles.statValue}>{formatMoney(balance)}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🌱</Text>
            <Text style={styles.statLabel}>Assets owned</Text>
            <Text style={styles.statValue}>{Object.keys(portfolio).length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🤝</Text>
            <Text style={styles.statLabel}>Trades made</Text>
            <Text style={styles.statValue}>{playerStats.totalTrades}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Market whispers</Text>
            <Text style={styles.sectionCaption}>News can nudge the market. Stay curious.</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.newsCard} onPress={() => router.push('/market')} activeOpacity={0.8}>
          <Text style={styles.newsEmoji}>📰</Text>
          <View style={styles.newsCopy}>
            <Text style={styles.newsLabel}>LATEST UPDATE</Text>
            <Text style={styles.newsHeadline} numberOfLines={2}>
              {latestNews?.headline ?? 'No fresh headlines yet. Check back soon for market updates.'}
            </Text>
          </View>
          <Text style={styles.newsArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Trending now</Text>
            <Text style={styles.sectionCaption}>A few lively corners of the market.</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/market')} activeOpacity={0.75}>
            <Text style={{ color: Colors.primary[600], fontSize: 13, fontWeight: '800' }}>See all</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.trendGrid}>
          {trending.map((item) => (
            <View key={item.name} style={styles.trendCard}>
              <View style={styles.trendHeader}>
                <Text style={styles.trendName}>{item.emoji} {item.name}</Text>
                <Text style={[
                  styles.trendChange,
                  { color: item.change >= 0 ? Colors.success[600] : Colors.error[600] },
                ]}>
                  {item.change >= 0 ? '+' : ''}{item.change.toFixed(2)}%
                </Text>
              </View>
              <Text style={styles.trendPrice}>{formatMoney(item.price)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>What would you like to do?</Text>
            <Text style={styles.sectionCaption}>Pick your next little adventure.</Text>
          </View>
        </View>
        <View style={styles.actionGrid}>
          {actions.map(({ Icon, ...action }) => (
            <TouchableOpacity
              key={action.title}
              style={styles.actionCard}
              onPress={() => router.push(action.route)}
              activeOpacity={0.8}
            >
              <View style={styles.actionIcon}><Icon size={23} color={Colors.primary[700]} strokeWidth={2.2} /></View>
              <Text style={styles.actionLabel}>{action.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      </ScrollView>
      {isChristmasSeason() && <ChristmasSnowfall />}
    </View>
  );
}
