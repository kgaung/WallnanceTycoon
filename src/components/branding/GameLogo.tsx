import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/src/components/LocalizedText';
import Layout from '../../constants/Layout';
import WallnanceMark from './WallnanceMark';

export default function GameLogo() {
  const styles = createStyles();
  return (
    <View style={styles.container}>
      <WallnanceMark size={76} />
      <Text style={styles.logoTitle}>WALLNANCE</Text>
      <Text style={styles.logoSubtitle}>TYCOON</Text>
    </View>
  );
}

const createStyles = () => StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.md,
    gap: Layout.spacing.xs,
  },
  logoTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 34,
    color: '#784330',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  logoSubtitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 22,
    color: '#587650',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginTop: Layout.spacing.xs,
  },
});
