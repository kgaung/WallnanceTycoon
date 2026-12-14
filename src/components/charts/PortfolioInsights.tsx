import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import type { Transaction } from '@/src/types/game';

export interface PortfolioInsightAsset {
  name: string;
  emoji: string;
  value: number;
  cost: number;
  quantity: number;
  change: number;
  gainLoss: number;
}

interface PortfolioInsightsProps {
  assets: PortfolioInsightAsset[];
  transactions: Transaction[];
  totalValue: number;
  totalCost: number;
  totalChange: number;
}

const colors = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DB2777', '#0891B2'];
type InsightTab = 'Distribution' | 'Performance' | 'History';

export default function PortfolioInsights({
  assets,
  transactions,
  totalValue,
  totalCost,
  totalChange,
}: PortfolioInsightsProps) {
  const { colors: theme, styles } = useThemeStyles(createStyles);
  const [selectedTab, setSelectedTab] = useState<InsightTab>('Distribution');
  const tabs: InsightTab[] = ['Distribution', 'Performance', 'History'];
  const recentTransactions = transactions.slice(0, 6);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>PORTFOLIO ANALYSIS</Text>
          <Text style={styles.title}>Your assets, at a glance</Text>
        </View>
        <View style={styles.holdingsBadge}>
          <Text style={styles.holdingsText}>{assets.length} holdings</Text>
        </View>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Invested</Text>
          <Text style={styles.summaryValue}>${totalCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Unrealized P&L</Text>
          <Text style={[
            styles.summaryValue,
            { color: totalValue >= totalCost ? theme.success[600] : theme.error[600] },
          ]}>
            {totalValue - totalCost >= 0 ? '+' : ''}${(totalValue - totalCost).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            <Text style={styles.summaryPercent}> ({totalChange >= 0 ? '+' : ''}{totalChange.toFixed(2)}%)</Text>
          </Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedTab === tab }}
            onPress={() => setSelectedTab(tab)}
            style={[styles.tab, selectedTab === tab && styles.activeTab]}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.activeTabText]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {selectedTab === 'Distribution' && (
        <View style={styles.rows}>
          {assets.length ? [...assets].sort((a, b) => b.value - a.value).map((asset, index) => {
            const share = totalValue > 0 ? (asset.value / totalValue) * 100 : 0;
            return (
              <View key={asset.name} style={styles.distributionRow}>
                <View style={styles.rowTop}>
                  <View style={styles.assetIdentity}>
                    <View style={[styles.colorDot, { backgroundColor: colors[index % colors.length] }]} />
                    <Text style={styles.assetName}>{asset.emoji} {asset.name}</Text>
                  </View>
                  <View style={styles.valueCopy}>
                    <Text style={styles.assetValue}>${asset.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Text>
                    <Text style={styles.shareValue}>{share.toFixed(1)}%</Text>
                  </View>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.min(share, 100)}%`, backgroundColor: colors[index % colors.length] }]} />
                </View>
              </View>
            );
          }) : <Text style={styles.emptyText}>Your holdings will appear here once you make your first trade.</Text>}
        </View>
      )}

      {selectedTab === 'Performance' && (
        <View style={styles.rows}>
          {assets.length ? [...assets].sort((a, b) => b.change - a.change).map((asset) => {
            const magnitude = Math.abs(asset.change);
            const maximum = Math.max(...assets.map((item) => Math.abs(item.change)), 1);
            const isPositive = asset.change >= 0;
            return (
              <View key={asset.name} style={styles.performanceRow}>
                <View style={styles.rowTop}>
                  <View style={styles.assetIdentity}>
                    <Text style={styles.performanceEmoji}>{asset.emoji}</Text>
                    <View>
                      <Text style={styles.assetName}>{asset.name}</Text>
                      <Text style={styles.smallCaption}>${asset.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} value</Text>
                    </View>
                  </View>
                  <View style={styles.performanceValue}>
                    <Text style={[styles.returnValue, { color: isPositive ? theme.success[600] : theme.error[600] }]}>
                      {isPositive ? '+' : ''}{asset.change.toFixed(2)}%
                    </Text>
                    <Text style={[styles.smallCaption, { color: isPositive ? theme.success[600] : theme.error[600] }]}>
                      {isPositive ? '+' : ''}${asset.gainLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <View style={styles.performanceTrack}>
                  <View style={styles.performanceCenter} />
                  <View style={[
                    styles.performanceBar,
                    {
                      width: `${Math.max((magnitude / maximum) * 48, 1)}%`,
                      left: isPositive ? '50%' : undefined,
                      right: isPositive ? undefined : '50%',
                      backgroundColor: isPositive ? theme.success[500] : theme.error[500],
                    },
                  ]} />
                </View>
              </View>
            );
          }) : <Text style={styles.emptyText}>Performance appears here after you add assets.</Text>}
        </View>
      )}

      {selectedTab === 'History' && (
        <View style={styles.rows}>
          {recentTransactions.length ? recentTransactions.map((transaction) => {
            const isBuy = transaction.type === 'buy';
            return (
              <View key={transaction.id} style={styles.transactionRow}>
                <View style={[styles.transactionIcon, { backgroundColor: isBuy ? theme.primary[50] : theme.accent[50] }]}>
                  <Text style={styles.transactionEmoji}>{isBuy ? '↗' : '↙'}</Text>
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.assetName}>{isBuy ? 'Bought' : 'Sold'} {transaction.coinName}</Text>
                  <Text style={styles.smallCaption}>
                    {transaction.quantity.toLocaleString(undefined, { maximumFractionDigits: 6 })} units · {new Date(transaction.timestamp).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.transactionValue}>
                  <Text style={styles.assetValue}>
                    {isBuy ? '−' : '+'}${transaction.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </Text>
                  {!isBuy && transaction.profitLoss !== undefined && (
                    <Text style={[
                      styles.smallCaption,
                      { color: transaction.profitLoss >= 0 ? theme.success[600] : theme.error[600] },
                    ]}>
                      {transaction.profitLoss >= 0 ? '+' : ''}${transaction.profitLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })} P&L
                    </Text>
                  )}
                </View>
              </View>
            );
          }) : <Text style={styles.emptyText}>Your buy and sell activity will show here.</Text>}
        </View>
      )}
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Layout.spacing.md },
  headerCopy: { flex: 1 },
  eyebrow: { fontFamily: 'Nunito-Bold', fontSize: 10, letterSpacing: 1.2, color: Colors.primary[600], marginBottom: 4 },
  title: { fontFamily: 'Nunito-Bold', fontSize: 18, color: Colors.text },
  holdingsBadge: { backgroundColor: Colors.primary[50], paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  holdingsText: { fontFamily: 'Nunito-Bold', fontSize: 11, color: Colors.primary[700] },
  summary: { flexDirection: 'row', backgroundColor: Colors.background, padding: 14, borderRadius: 16, marginBottom: Layout.spacing.md },
  summaryItem: { flex: 1 },
  summaryDivider: { width: 1, backgroundColor: Colors.border, marginHorizontal: 12 },
  summaryLabel: { fontFamily: 'Nunito-Regular', fontSize: 11, color: Colors.neutral[500], marginBottom: 4 },
  summaryValue: { fontFamily: 'Nunito-Bold', fontSize: 14, color: Colors.text },
  summaryPercent: { fontFamily: 'Nunito-SemiBold', fontSize: 11, color: Colors.neutral[500] },
  tabs: { flexDirection: 'row', backgroundColor: Colors.background, borderRadius: 14, padding: 4, marginBottom: Layout.spacing.md },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 11 },
  activeTab: { backgroundColor: Colors.card, ...Layout.shadows.small },
  tabText: { fontFamily: 'Nunito-SemiBold', fontSize: 12, color: Colors.neutral[500] },
  activeTabText: { color: Colors.primary[700] },
  rows: { gap: 14 },
  distributionRow: { gap: 7 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  assetIdentity: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  colorDot: { width: 9, height: 9, borderRadius: 5 },
  assetName: { fontFamily: 'Nunito-Bold', fontSize: 13, color: Colors.text, flexShrink: 1 },
  valueCopy: { alignItems: 'flex-end' },
  assetValue: { fontFamily: 'Nunito-Bold', fontSize: 12, color: Colors.text },
  shareValue: { fontFamily: 'Nunito-SemiBold', fontSize: 10, color: Colors.neutral[500], marginTop: 2 },
  track: { height: 6, overflow: 'hidden', borderRadius: 6, backgroundColor: Colors.neutral[100] },
  fill: { height: '100%', borderRadius: 6 },
  performanceRow: { gap: 8 },
  performanceEmoji: { fontSize: 20 },
  smallCaption: { fontFamily: 'Nunito-Regular', fontSize: 10, color: Colors.neutral[500], marginTop: 2 },
  performanceValue: { alignItems: 'flex-end' },
  returnValue: { fontFamily: 'Nunito-Bold', fontSize: 13 },
  performanceTrack: { height: 6, position: 'relative', borderRadius: 6, backgroundColor: Colors.neutral[100] },
  performanceCenter: { position: 'absolute', top: -2, bottom: -2, left: '50%', width: 1, backgroundColor: Colors.neutral[400], zIndex: 1 },
  performanceBar: { position: 'absolute', top: 0, bottom: 0, borderRadius: 6 },
  transactionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  transactionIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  transactionEmoji: { fontFamily: 'Nunito-Bold', fontSize: 17, color: Colors.primary[600] },
  transactionInfo: { flex: 1 },
  transactionValue: { alignItems: 'flex-end' },
  emptyText: { fontFamily: 'Nunito-Regular', fontSize: 12, lineHeight: 18, color: Colors.neutral[500], textAlign: 'center', paddingVertical: 16 },
});
