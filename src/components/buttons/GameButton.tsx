import React from 'react';
import { 
  StyleSheet, 
  StyleProp, 
  ViewStyle, 
  TextStyle,
  Animated,
  Pressable
} from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '../../constants/Colors';
import Layout from '../../constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import { useSoundEffect } from '@/src/components/AudioProvider';

type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'outline';

interface GameButtonProps {
  title: string;
  onPress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  variant?: ButtonVariant;
  icon?: React.ComponentType<{ size: number; color: string }>;
}

export default function GameButton({ 
  title, 
  onPress, 
  containerStyle,
  style, 
  textStyle,
  disabled = false,
  variant = 'primary',
  icon: Icon,
}: GameButtonProps) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const playSoundEffect = useSoundEffect();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };
  
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      onPress={() => {
        playSoundEffect();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={({ pressed }) => [
        containerStyle,
        { opacity: pressed || disabled ? 0.9 : 1 }
      ]}
    >
      <Animated.View 
        style={[
          styles.button, 
          styles[variant],
          disabled && styles.disabled,
          { transform: [{ scale: scaleAnim }] },
          style
        ]}
      >
        <Text style={[
          styles.buttonText,
          variant === 'secondary' && styles.secondaryText,
          variant === 'danger' && styles.dangerText,
          variant === 'outline' && styles.outlineText,
          textStyle,
          disabled && styles.disabledText,
        ]}>
          {Icon ? <Icon size={16} color={variant === 'secondary' ? Colors.primary[700] : '#FFFFFF'} /> : null}
          {title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  button: {
    minHeight: 48,
    backgroundColor: Colors.primary[600],
    borderColor: Colors.primary[700],
    borderWidth: 1,
    borderRadius: Layout.borderRadius.pill,
    paddingVertical: Layout.spacing.md,
    paddingHorizontal: Layout.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Layout.shadows.medium,
  },
  primary: {
    backgroundColor: Colors.primary[600],
    borderColor: Colors.primary[700],
  },
  secondary: {
    backgroundColor: Colors.secondary[100],
    borderColor: Colors.secondary[300],
  },
  success: {
    backgroundColor: Colors.secondary[600],
    borderColor: Colors.secondary[700],
  },
  danger: {
    backgroundColor: Colors.primary[50],
    borderColor: Colors.primary[200],
  },
  outline: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  buttonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: '#FFFCF5',
  },
  secondaryText: {
    color: Colors.secondary[800],
  },
  dangerText: {
    color: Colors.primary[700],
  },
  outlineText: {
    color: Colors.primary[700],
  },
  disabled: {
    backgroundColor: Colors.neutral[200],
    borderColor: Colors.neutral[300],
    ...Layout.shadows.small,
  },
  disabledText: {
    color: Colors.neutral[500],
  },
});
