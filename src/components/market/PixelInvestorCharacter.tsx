import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

export interface InvestorPalette {
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
  shoes: string;
}

export const PIXEL_INVESTORS = [
  { id: 'mina', name: 'Mina', style: 'Careful investor', palette: { hair: '#49342B', skin: '#E9B993', outfit: '#3E8969', accent: '#EEC15A', shoes: '#49342B' } },
  { id: 'theo', name: 'Theo', style: 'Trend watcher', palette: { hair: '#302C42', skin: '#D49A78', outfit: '#7567B5', accent: '#E9C5F3', shoes: '#333044' } },
  { id: 'aye', name: 'Aye', style: 'Long-term thinker', palette: { hair: '#242222', skin: '#E2AA83', outfit: '#C27A46', accent: '#F1D17A', shoes: '#43352C' } },
  { id: 'kai', name: 'Kai', style: 'Momentum follower', palette: { hair: '#513A2F', skin: '#F0C7A5', outfit: '#3D7891', accent: '#E8C25C', shoes: '#354351' } },
  { id: 'nora', name: 'Nora', style: 'Value seeker', palette: { hair: '#332B2B', skin: '#C98763', outfit: '#A84F63', accent: '#F1D17A', shoes: '#43352C' } },
  { id: 'leo', name: 'Leo', style: 'Patient planner', palette: { hair: '#6B4B36', skin: '#E5B48E', outfit: '#50794D', accent: '#E9C5F3', shoes: '#49342B' } },
] as const;

const AnimatedView = Animated.View;

export default function PixelInvestorCharacter({ palette, animated = true }: { palette: InvestorPalette; animated?: boolean }) {
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    const idle = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 720, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 720, useNativeDriver: true }),
      ])
    );
    idle.start();
    return () => idle.stop();
  }, [animated, bob]);

  return (
    <AnimatedView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.sprite, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }] }]}
    >
      <Svg width={52} height={66} viewBox="0 0 64 80" shapeRendering="crispEdges">
        {/* Hair and face */}
        <Rect x="16" y="8" width="32" height="8" fill={palette.hair} />
        <Rect x="16" y="16" width="8" height="12" fill={palette.hair} />
        <Rect x="40" y="16" width="8" height="12" fill={palette.hair} />
        <Rect x="24" y="16" width="16" height="20" fill={palette.skin} />
        <Rect x="28" y="24" width="4" height="4" fill="#263238" />
        <Rect x="36" y="24" width="4" height="4" fill="#263238" />
        <Rect x="30" y="32" width="8" height="3" fill="#9B5B4A" />
        <Rect x="28" y="36" width="8" height="4" fill={palette.skin} />
        {/* Jacket and arms */}
        <Rect x="16" y="40" width="32" height="20" fill={palette.outfit} />
        <Rect x="8" y="42" width="8" height="16" fill={palette.outfit} />
        <Rect x="48" y="42" width="8" height="16" fill={palette.outfit} />
        <Rect x="28" y="40" width="8" height="20" fill={palette.accent} />
        <Rect x="24" y="44" width="4" height="4" fill="#FFF8E8" />
        <Rect x="36" y="44" width="4" height="4" fill="#FFF8E8" />
        {/* Trousers and shoes */}
        <Rect x="20" y="60" width="8" height="12" fill="#35506B" />
        <Rect x="36" y="60" width="8" height="12" fill="#35506B" />
        <Rect x="16" y="72" width="16" height="8" fill={palette.shoes} />
        <Rect x="32" y="72" width="16" height="8" fill={palette.shoes} />
        {/* A tiny market badge */}
        <Rect x="40" y="48" width="4" height="4" fill="#F7D56B" />
      </Svg>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  sprite: { width: 56, height: 68, alignItems: 'center', justifyContent: 'center' },
});
