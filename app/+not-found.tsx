import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

export default function NotFoundScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text style={styles.text}>This screen doesn't exist.</Text>
        <Link href="/" style={styles.link}>
          <Text>Go to home screen!</Text>
        </Link>
      </View>
    </>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.background,
  },
  text: {
    fontSize: 20,
    fontWeight: 600,
    color: Colors.text,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
    color: Colors.primary[500],
  },
});
