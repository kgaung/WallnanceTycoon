import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '../../constants/Colors';
import Layout from '../../constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

export default function GameLogo() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.logoTitle}>🚀 WALLNANCE</Text>
      <Text style={styles.logoSubtitle}>TYCOON 💼</Text>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.md,
  },
  logoTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 34,
    color: Colors.primary[600],
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  logoSubtitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 22,
    color: Colors.accent[500],
    letterSpacing: 1.2,
    textAlign: 'center',
    marginTop: Layout.spacing.xs,
  },
});