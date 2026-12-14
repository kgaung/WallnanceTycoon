import { View, StyleSheet } from 'react-native';
import Text from '@/src/components/LocalizedText';
import { useCompanyName } from '@/src/hooks/useCompanyName';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';

export default function DashboardTopBar() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { companyName } = useCompanyName();
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🏦 Wallnance</Text>
      <Text style={styles.company}>{companyName}</Text>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontFamily: 'Nunito-ExtraBold',
    fontSize: 20,
    color: Colors.primary[700],
  },
  company: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[600],
  },
});