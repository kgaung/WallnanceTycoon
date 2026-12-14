import { View, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import Text from '@/src/components/LocalizedText';
import { router } from 'expo-router';
import { ChartLine as LineChart, Users } from 'lucide-react-native';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { useCompanyName } from '@/src/hooks/useCompanyName';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useMarketPrices, getMarketItemByName } from '@/src/hooks/market/useMarketPrices';
import { useMarketNews } from '@/src/hooks/market/useMarketNews';
import { formatMoney } from '@/utils/number';
import MiniCard from '@/src/components/dashboard/MiniCard';
import DashboardButton from '@/src/components/dashboard/DashboardButton';

export default function DashboardScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { companyName } = useCompanyName();
  const { balance, portfolio, playerStats } = usePlayerFinances();
  const tokens = useMarketPrices();
  const { news } = useMarketNews();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;

  const topN = (arr: any[] = [], key: string, n = 3, desc = true) =>
    [...(arr || [])]
      .sort((a, b) => desc ? b[key] - a[key] : a[key] - b[key])
      .slice(0, n);

  if (!tokens || tokens.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={[styles.loadingText, isSmallScreen && styles.loadingTextSmall]}>
          📉 Loading market data...
        </Text>
      </View>
    );
  }

  const hotCoins = topN(tokens, 'price', 3);
  const topGainers = topN(tokens, 'change', 3);
  const topVolume = topN(tokens, 'volume24h', 3); // ✅ fixed key

  // ✅ Real equity value: cash + portfolio holdings at current market price
  const calculateEquityValue = (): number => {
    const portfolioValue = Object.entries(portfolio).reduce((total, [name, entry]) => {
      if (typeof entry !== 'object' || entry === null || !('quantity' in entry)) return total;
      const marketItem = getMarketItemByName(tokens, name);
      const currentPrice = marketItem && typeof marketItem === 'object' ? marketItem.price : entry.avgPrice;
      return total + entry.quantity * currentPrice;
    }, 0);
    return balance + portfolioValue;
  };

  // ✅ Trust based on win rate + trade activity
  const calculateTrust = (): number => {
    const { totalTrades, profitableTrades } = playerStats;
    if (totalTrades === 0) return 0;
    const winRate = profitableTrades / totalTrades;
    const activityScore = Math.min(totalTrades / 50, 1);
    const trust = Math.round((winRate * 70 + activityScore * 30));
    return Math.min(trust, 100);
  };

  // ✅ Dynamic news from hook, fallback if empty
  const latestNews: string =
    news && news.length > 0
      ? news[0].headline
      : `${topGainers[0]?.name ?? 'Market'} is trending · Check the latest prices`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.header, isSmallScreen && styles.headerSmall]}>
        <Text style={[styles.title, isSmallScreen && styles.titleSmall]}>Wallnance Overview</Text>
        <Text style={[styles.subtitle, isSmallScreen && styles.subtitleSmall]}>
          All your assets & market insights in one place
        </Text>
      </View>

      <View style={[styles.statsContainer, isSmallScreen && styles.statsContainerSmall]}>
        <View style={[styles.statCard, isSmallScreen && styles.statCardSmall]}>
          <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Balance</Text>
          <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
            💰 {formatMoney(balance)}
          </Text>
        </View>
        <View style={[styles.statCard, isSmallScreen && styles.statCardSmall]}>
          <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Trust</Text>
          <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
            📈 {calculateTrust()}%
          </Text>
        </View>
        <View style={[styles.statCard, isSmallScreen && styles.statCardSmall]}>
          <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>Equity Value</Text>
          <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>
            🏦 {formatMoney(calculateEquityValue())}
          </Text>
        </View>
      </View>

      <View style={[styles.cardRow, isSmallScreen && styles.cardRowSmall]}>
        <MiniCard title="Hot Coins" items={hotCoins} />
        <MiniCard title="Top Gainer" items={topGainers} />
        <MiniCard title="Top Volume" items={topVolume} />
      </View>

      <View style={[styles.marketPreviewCard, isSmallScreen && styles.marketPreviewCardSmall]}>
        <Text style={[styles.marketPreviewTitle, isSmallScreen && styles.marketPreviewTitleSmall]}>
          Market Snapshot
        </Text>
        <Text style={[styles.marketPreviewSubtitle, isSmallScreen && styles.marketPreviewSubtitleSmall]}>
          {topGainers[0] && typeof topGainers[0].change === 'number' &&
           topVolume[0] && typeof topVolume[0].volume24h === 'number'
            ? `${topGainers[0].name} ${topGainers[0].change >= 0 ? '▲' : '▼'} ${Math.abs(topGainers[0].change).toFixed(1)}% · ${topVolume[0].name} vol $${topVolume[0].volume24h.toLocaleString()}`
            : '📉 Market data loading...'}
        </Text>
      </View>

      <View style={[styles.section, isSmallScreen && styles.sectionSmall]}>
        <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>📢 News & Events</Text>
        <Text style={[styles.marketPreviewSubtitle, isSmallScreen && styles.marketPreviewSubtitleSmall]}>
          {latestNews}
        </Text>
      </View>

      <View style={[styles.section, isSmallScreen && styles.sectionSmall]}>
        <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>Quick Actions</Text>
        <View style={[styles.buttonsGrid, isSmallScreen && styles.buttonsGridSmall]}>
          <DashboardButton
            icon={LineChart}
            label="💹 View Markets"
            onPress={() => router.push('/market')}
          />
          <DashboardButton
            icon={Users}
            label="👛 Portfolio"
            onPress={() => router.push('/portfolio')}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.spacing.lg, paddingBottom: Layout.spacing.xxl },
  loadingText: { padding: 20, fontSize: 16, textAlign: 'center', color: Colors.neutral[600] },
  loadingTextSmall: { fontSize: 14, padding: 16 },
  header: { marginBottom: Layout.spacing.xl, marginTop: Layout.spacing.xl },
  headerSmall: { marginBottom: Layout.spacing.lg, marginTop: Layout.spacing.lg },
  title: { fontFamily: 'Nunito-Bold', fontSize: 32, color: Colors.primary[700], marginBottom: Layout.spacing.xs },
  titleSmall: { fontSize: 24 },
  subtitle: { fontFamily: 'Nunito-Regular', fontSize: 18, color: Colors.neutral[600] },
  subtitleSmall: { fontSize: 14 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Layout.spacing.xl, gap: Layout.spacing.md, flexWrap: 'wrap' },
  statsContainerSmall: { marginBottom: Layout.spacing.lg, gap: Layout.spacing.sm },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Layout.borderRadius.md, padding: Layout.spacing.md, alignItems: 'center', ...Layout.shadows.small, minWidth: 100 },
  statCardSmall: { padding: Layout.spacing.sm, minWidth: 80 },
  statLabel: { fontFamily: 'Nunito-Regular', fontSize: 13, color: Colors.neutral[600], marginBottom: Layout.spacing.xs, textAlign: 'center' },
  statLabelSmall: { fontSize: 11 },
  statValue: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.primary[700], textAlign: 'center' },
  statValueSmall: { fontSize: 14 },
  cardRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: Layout.spacing.lg, gap: Layout.spacing.md, flexWrap: 'wrap', rowGap: Layout.spacing.md },
  cardRowSmall: { marginBottom: Layout.spacing.md, gap: Layout.spacing.sm, rowGap: Layout.spacing.sm },
  marketPreviewCard: { backgroundColor: Colors.card, borderRadius: Layout.borderRadius.md, padding: Layout.spacing.md, marginBottom: Layout.spacing.xl, ...Layout.shadows.small },
  marketPreviewCardSmall: { padding: Layout.spacing.sm, marginBottom: Layout.spacing.lg },
  marketPreviewTitle: { fontFamily: 'Nunito-Bold', fontSize: 16, color: Colors.primary[700], marginBottom: Layout.spacing.xs },
  marketPreviewTitleSmall: { fontSize: 14 },
  marketPreviewSubtitle: { fontFamily: 'Nunito-Regular', fontSize: 14, color: Colors.neutral[600] },
  marketPreviewSubtitleSmall: { fontSize: 12 },
  section: { marginBottom: Layout.spacing.xl },
  sectionSmall: { marginBottom: Layout.spacing.lg },
  sectionTitle: { fontFamily: 'Nunito-Bold', fontSize: 20, color: Colors.primary[700], marginBottom: Layout.spacing.md },
  sectionTitleSmall: { fontSize: 16, marginBottom: Layout.spacing.sm },
  buttonsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Layout.spacing.md },
  buttonsGridSmall: { gap: Layout.spacing.sm },
});