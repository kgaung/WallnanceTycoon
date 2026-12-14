import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { formatMoney } from '@/utils/number';   // move helper later

interface Props {
  balance: number;
  equity: number;
  trust: number;
}

export default function WalletCard({ balance, equity, trust }: Props) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Balance</Text>
      <Text style={styles.value}>💰 {formatMoney(balance)}</Text>
      <Text style={styles.label}>Equity</Text>
      <Text style={styles.value}>🏦 {formatMoney(equity)}</Text>
      <Text style={styles.label}>Trust</Text>
      <Text style={styles.value}>📈 {trust}%</Text>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    ...Layout.shadows.small,
  },
  label: {
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    color: Colors.neutral[600],
  },
  value: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.primary[700],
    marginBottom: 4,
  },
});