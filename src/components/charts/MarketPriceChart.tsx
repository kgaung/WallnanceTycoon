import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import SparkLine from './SparkLine';
import type { PriceHistoryPoint } from '@/src/hooks/market/priceHistory';

type Range = '1D' | '1W' | '1M';

const RANGE_OPTIONS: Array<{ label: Range; duration: number }> = [
  { label: '1D', duration: 24 * 60 * 60 * 1000 },
  { label: '1W', duration: 7 * 24 * 60 * 60 * 1000 },
  { label: '1M', duration: 30 * 24 * 60 * 60 * 1000 },
];

interface Props {
  history: PriceHistoryPoint[];
  currentPrice: number;
}

export default function MarketPriceChart({ history, currentPrice }: Props) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>('1D');
  const selectedRange = RANGE_OPTIONS.find((option) => option.label === range) ?? RANGE_OPTIONS[0];
  const visibleHistory = useMemo(() => {
    const cutoff = Date.now() - selectedRange.duration;
    return history.filter((point) => point.timestamp >= cutoff);
  }, [history, selectedRange.duration]);

  const prices = visibleHistory.map((point) => point.price);
  if (visibleHistory.length > 0 && visibleHistory[visibleHistory.length - 1].price !== currentPrice) {
    prices.push(currentPrice);
  }

  const firstPrice = visibleHistory[0]?.price;
  const changePercent = firstPrice && visibleHistory.length > 1
    ? ((currentPrice - firstPrice) / firstPrice) * 100
    : null;
  const hasFullRange = history[0]?.timestamp <= Date.now() - selectedRange.duration;
  const isPositive = changePercent === null || changePercent >= 0;
  const chartWidth = Math.max(170, Math.min(width - 112, 360));
  const chartHeight = width < 600 ? 52 : 76;

  return (
    <View style={[styles.container, width < 600 && styles.containerCompact]}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>Price trend</Text>
          <Text style={styles.caption}>Saved market prices</Text>
        </View>
        {changePercent !== null && (
          <View style={[styles.changePill, isPositive ? styles.changePillUp : styles.changePillDown]}>
            <Text style={[styles.changeText, isPositive ? styles.changeTextUp : styles.changeTextDown]}>
              {changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%
            </Text>
          </View>
        )}
      </View>

      <View style={styles.rangeRow}>
        {RANGE_OPTIONS.map((option) => (
          <Pressable
            key={option.label}
            style={[
              styles.rangeButton,
              width < 600 && styles.rangeButtonCompact,
              range === option.label && styles.rangeButtonActive,
            ]}
            onPress={() => setRange(option.label)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${option.label} price trend`}
            accessibilityState={{ selected: range === option.label }}
          >
            <Text style={[styles.rangeText, range === option.label && styles.rangeTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.chartArea, width < 600 && styles.chartAreaCompact]}>
        {prices.length > 1 ? (
          <SparkLine
            points={prices}
            width={chartWidth}
            height={chartHeight}
            strokeWidth={2.5}
            colorUp={Colors.secondary[600]}
            colorDown={Colors.primary[600]}
          />
        ) : (
          <Text style={styles.emptyText}>
            Collecting price history. The trend will appear as prices update.
          </Text>
        )}
      </View>
      {visibleHistory.length > 0 && (
        <Text style={styles.historyCaption}>
          {hasFullRange
            ? 'Full period saved.'
            : 'Showing saved prices only. Coverage grows over time.'}
        </Text>
      )}
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.md,
    marginTop: Layout.spacing.sm,
  },
  containerCompact: {
    padding: Layout.spacing.sm,
    marginTop: Layout.spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.sm,
  },
  titleGroup: {
    flex: 1,
  },
  title: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.text,
  },
  caption: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  changePill: {
    borderRadius: Layout.borderRadius.pill,
    paddingHorizontal: Layout.spacing.sm,
    paddingVertical: Layout.spacing.xs,
  },
  changePillUp: {
    backgroundColor: Colors.secondary[100],
  },
  changePillDown: {
    backgroundColor: Colors.primary[100],
  },
  changeText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
  },
  changeTextUp: {
    color: Colors.secondary[800],
  },
  changeTextDown: {
    color: Colors.primary[700],
  },
  rangeRow: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: Layout.spacing.xs,
    marginBottom: Layout.spacing.xs,
  },
  rangeButton: {
    minWidth: 42,
    minHeight: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rangeButtonCompact: {
    minHeight: 26,
  },
  rangeButtonActive: {
    backgroundColor: Colors.secondary[100],
    borderColor: Colors.secondary[300],
  },
  rangeText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
  },
  rangeTextActive: {
    color: Colors.secondary[800],
  },
  chartArea: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  chartAreaCompact: {
    minHeight: 52,
  },
  emptyText: {
    fontFamily: 'Nunito-Regular',
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: Layout.spacing.sm,
  },
  historyCaption: {
    fontFamily: 'Nunito-Regular',
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'right',
    marginTop: Layout.spacing.xs,
  },
});
