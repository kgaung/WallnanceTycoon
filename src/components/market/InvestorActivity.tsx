import { StyleSheet, View } from 'react-native';
import { Users } from 'lucide-react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import PixelInvestorCharacter from './PixelInvestorCharacter';
import { useInvestorActivity } from '@/src/hooks/market/investorActivity';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

const formatOrderAmount = (amount: number): string =>
  amount >= 100_000 ? `$${(amount / 1000).toFixed(0)}K` : `$${(amount / 1000).toFixed(1)}K`;

export default function InvestorActivity() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const latestOrder = useInvestorActivity();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Users size={16} color={Colors.primary[700]} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Investor Activity</Text>
        </View>
        <View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>LIVE</Text></View>
      </View>

      {latestOrder ? (
        <View style={styles.orderRow}>
          <PixelInvestorCharacter palette={latestOrder.investor.palette} />
          <View style={styles.orderCopy}>
            <Text style={styles.investorName}>
              {latestOrder.investor.name} · <Text>{latestOrder.investor.style}</Text>
            </Text>
            <Text style={styles.orderDescription}>
              <Text>{latestOrder.side === 'buy' ? 'Bought' : 'Sold'}</Text> {latestOrder.asset.name} {latestOrder.asset.emoji}
            </Text>
            <Text style={styles.orderMeta}>
              {formatOrderAmount(latestOrder.amount)} <Text>order · price</Text> {latestOrder.side === 'buy' ? '+' : '−'}{latestOrder.impactPercent.toFixed(2)}%
            </Text>
          </View>
          <View style={[styles.sideBadge, latestOrder.side === 'buy' ? styles.buyBadge : styles.sellBadge]}>
            <Text style={[styles.sideText, { color: latestOrder.side === 'buy' ? Colors.success[700] : Colors.error[600] }]}>
              {latestOrder.side === 'buy' ? 'BUY' : 'SELL'}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={styles.waitingText}>Investors are reviewing the market. First order arrives shortly.</Text>
      )}
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  card: {
    marginBottom: Layout.spacing.md,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary[50] },
  headerCopy: { flex: 1 },
  title: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 14 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: Colors.success[50] },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success[600] },
  liveText: { color: Colors.success[700], fontFamily: 'Nunito-Bold', fontSize: 10, letterSpacing: 0.5 },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, padding: 9, borderRadius: Layout.borderRadius.md, backgroundColor: Colors.background },
  orderCopy: { flex: 1, minWidth: 0 },
  investorName: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 12 },
  orderDescription: { marginTop: 2, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 12 },
  orderMeta: { marginTop: 2, color: Colors.primary[700], fontFamily: 'Nunito-SemiBold', fontSize: 11 },
  sideBadge: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8 },
  buyBadge: { backgroundColor: Colors.success[50] },
  sellBadge: { backgroundColor: Colors.error[50] },
  sideText: { fontFamily: 'Nunito-Bold', fontSize: 10 },
  waitingText: { marginTop: 14, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 12 },
});
