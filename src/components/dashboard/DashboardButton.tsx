import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';

interface Props {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  onPress: () => void;
}

export default function DashboardButton({ icon: Icon, label, onPress }: Props) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        isSmallScreen && styles.buttonSmall,
        pressed && styles.buttonPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon size={isSmallScreen ? 20 : 24} color={Colors.primary[600]} />
      <Text style={[styles.label, isSmallScreen && styles.labelSmall]}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  button: {
    flex: 1,
    minWidth: 140,
    flexBasis: '48%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.md,
    alignItems: 'center',
    gap: Layout.spacing.sm,
    ...Layout.shadows.small,
  },
  buttonSmall: {
    minWidth: 120,
    padding: Layout.spacing.sm,
    gap: Layout.spacing.xs,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  label: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    color: Colors.primary[700],
    textAlign: 'center',
  },
  labelSmall: {
    fontSize: 12,
  },
});