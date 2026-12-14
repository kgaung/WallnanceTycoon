console.log("Loading: app/index.tsx");

import { useEffect } from 'react';
import { router } from 'expo-router';
import { useCompanyName } from '@/src/hooks/useCompanyName';
import { View, StyleSheet } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

export default function IndexPage() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { companyName, isLoading, error } = useCompanyName();
  
  useEffect(() => {
    if (!isLoading) {
      try {
        if (companyName) {
          router.replace('/(tabs)');
        } else {
          router.replace('/(auth)/login');
        }
      } catch (error) {
        console.error('Navigation error:', error);
      }
    }
  }, [companyName, isLoading]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  // Return loading state while redirecting
  return (
    <View style={styles.container}>
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 16,
    color: Colors.neutral[600],
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 20,
  },
  errorText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 16,
    color: Colors.error[600],
    textAlign: 'center',
  },
});