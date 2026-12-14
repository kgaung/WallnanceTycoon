import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const SNOWFLAKES = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 47 + 7) % 100}%` as `${number}%`,
  size: 12 + (index % 3) * 3,
  duration: 7000 + (index % 5) * 1000,
  delay: index * 290,
  drift: index % 2 === 0 ? 18 : -18,
  opacity: 0.48 + (index % 3) * 0.12,
}));

function Snowflake({
  height,
  left,
  size,
  duration,
  delay,
  drift,
  opacity,
}: (typeof SNOWFLAKES)[number] & { height: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const fall = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration,
        delay,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    fall.start();
    return () => fall.stop();
  }, [delay, duration, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, height + 12],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, drift, 0],
  });

  return (
    <Animated.View
      style={[
        styles.snowflake,
        {
          left,
          width: size,
          height: size,
          opacity,
          transform: [{ translateX }, { translateY }],
        },
      ]}
    >
      <Text style={[styles.flake, { fontSize: size }]}>❄</Text>
    </Animated.View>
  );
}

export default function ChristmasSnowfall() {
  const { height } = useWindowDimensions();

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.container}
    >
      {SNOWFLAKES.map((snowflake) => (
        <Snowflake key={snowflake.id} {...snowflake} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    zIndex: 5,
  },
  snowflake: {
    position: 'absolute',
    top: 0,
    width: 22,
    alignItems: 'center',
  },
  flake: {
    color: '#D8ECF4',
    textShadowColor: 'rgba(255,255,255,0.65)',
    textShadowRadius: 5,
  },
});
