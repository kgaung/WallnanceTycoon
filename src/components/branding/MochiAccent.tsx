import { Cat, Sparkles } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

export default function MochiAccent({ size = 42 }: { size?: number }) {
  const { colors: Colors } = useThemeStyles(() => StyleSheet.create({}));
  return (
    <View accessibilityLabel="Mochi mascot" style={[styles.bubble, { width: size, height: size, borderRadius: size / 2, backgroundColor: Colors.accent[50], borderColor: Colors.accent[200] }]}>
      <Cat size={size * 0.52} color={Colors.primary[700]} strokeWidth={2.2} />
      <Sparkles size={size * 0.23} color={Colors.accent[700]} style={styles.sparkle} />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, ...Layout.shadows.small },
  sparkle: { position: 'absolute', right: 1, top: 2 },
});
