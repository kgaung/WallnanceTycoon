import React, { useCallback, useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import Svg, { Rect } from 'react-native-svg';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useTalkSoundEffect } from '@/src/components/AudioProvider';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import { useTranslation } from '@/src/hooks/settings/translations';

const TUTORIAL_STEPS = [
  {
    title: 'Welcome, Tycoon!',
    speech: "Mew! I'm Mochi, your little guide. Let's grow your cozy empire together.",
    description: 'Here is a quick tour of the places you will use most. You can replay it any time from Settings.',
  },
  {
    title: 'Your home base',
    speech: 'Your dashboard keeps the big picture in one paw-some place!',
    description: 'Check your cash, portfolio value, market trends, and the latest market news from Home.',
  },
  {
    title: 'Explore the market',
    speech: 'Take a peek at prices before you decide to buy or sell.',
    description: 'Browse coins and company shares, open an asset to see its chart, and check whether a move is simulated or a live 24-hour reference. Investors sometimes react to trends and can slightly nudge simulated coin prices; they never use your funds.',
  },
  {
    title: 'Keep an eye on your assets',
    speech: "Everything you've collected lives in your portfolio.",
    description: 'Review your holdings, analyze saved price history, and sell assets directly from your portfolio.',
  },
  {
    title: 'Learn, play, and earn',
    speech: 'Little lessons and challenges help you learn as you play!',
    description: 'Visit Learn for lessons and in-game rewards, and check Events for time-limited activities. Have fun, and ask me for this tour again in Settings.',
  },
] as const;

const CAT_COLORS: Record<string, string> = {
  K: '#5B4035',
  C: '#EDB75F',
  P: '#E98C9A',
  E: '#332821',
  O: '#E8897B',
  B: '#719477',
};

const CAT_WALK_FRAMES = [
  [
    '....K......K....',
    '...KPK....KPK...',
    '..KCCK....KCCK..',
    '.KCCCCKKKKCCCCK.',
    'KCCCCCCCCCCCCCCK',
    'KCECCCCCCCECCCK',
    'KCCCCCCCCCCCCCCK',
    'KCCCOCCCCOCCCCK',
    '.KCCCCCCCCCCCCK.',
    '..KCCCCCCCCCCK..',
    '....KCCCCCCK....',
    '...KCCCCCCCCK..K',
    '...KCCBCCCCK.KK.',
    '...KCCCCCCK..K..',
    '..KCCK..KCCK....',
    '.KK..KK..KK..KK..',
  ],
  [
    '....K......K....',
    '...KPK....KPK...',
    '..KCCK....KCCK..',
    '.KCCCCKKKKCCCCK.',
    'KCCCCCCCCCCCCCCK',
    'KCECCCCCCCECCCK',
    'KCCCCCCCCCCCCCCK',
    'KCCCOCCCCOCCCCK',
    '.KCCCCCCCCCCCCK.',
    '..KCCCCCCCCCCK..',
    '....KCCCCCCK....',
    '...KCCCCCCCCK..K',
    '...KCCBCCCCK.KK.',
    '...KCCCCCCK..K..',
    '..KCCK..KCCK....',
    '..KK..KK..KK..KK.',
  ],
] as const;

function PixelCat({ frame, size }: { frame: number; size: number }) {
  const rows = CAT_WALK_FRAMES[frame];

  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {rows.flatMap((row, y) => {
        const cells = [...row.slice(0, 16)];
        const offsetX = Math.floor((16 - cells.length) / 2);
        return cells.map((cell, x) => (
          CAT_COLORS[cell] ? (
            <Rect
              key={`${y}-${x}`}
              x={offsetX + x}
              y={y}
              width={1}
              height={1}
              fill={CAT_COLORS[cell]}
            />
          ) : null
        ));
      })}
    </Svg>
  );
}

interface TutorialState {
  visible: boolean;
  openTutorial: () => void;
  closeTutorial: () => void;
}

export const useTycoonTutorial = create<TutorialState>((set) => ({
  visible: false,
  openTutorial: () => set({ visible: true }),
  closeTutorial: () => set({ visible: false }),
}));

interface TutorialOverlayProps {
  visible: boolean;
  onDismiss: () => void | Promise<void>;
  bottomOffset: number;
}

export function TycoonTutorialOverlay({
  visible,
  onDismiss,
  bottomOffset,
}: TutorialOverlayProps) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const playTalkSoundEffect = useTalkSoundEffect();
  const t = useTranslation();
  const isSmallScreen = width < 400;
  const [stepIndex, setStepIndex] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [typedCharacters, setTypedCharacters] = useState(0);
  const catFloat = useRef(new Animated.Value(0)).current;
  const speechPop = useRef(new Animated.Value(0)).current;
  const descriptionOpacity = useRef(new Animated.Value(0)).current;
  const step = TUTORIAL_STEPS[stepIndex];
  const speechText = t(step.speech);
  const isLastStep = stepIndex === TUTORIAL_STEPS.length - 1;

  useEffect(() => {
    if (!visible) return;
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(catFloat, {
          toValue: 1,
          duration: 220,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(catFloat, {
          toValue: 0,
          duration: 220,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [catFloat, visible]);

  useEffect(() => {
    if (!visible) return;
    const walkInterval = setInterval(() => {
      setWalkFrame((frame) => (frame === 0 ? 1 : 0));
    }, 180);
    return () => clearInterval(walkInterval);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    speechPop.setValue(0);
    Animated.spring(speechPop, {
      toValue: 1,
      speed: 22,
      bounciness: 8,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [speechPop, stepIndex, visible]);

  useEffect(() => {
    if (!visible) {
      setTypedCharacters(0);
      descriptionOpacity.setValue(0);
      return;
    }

    let characterIndex = 0;
    setTypedCharacters(0);
    descriptionOpacity.setValue(0);

    const typeInterval = setInterval(() => {
      characterIndex += 1;
      setTypedCharacters(characterIndex);

      const currentCharacter = speechText[characterIndex - 1];
      const previousCharacter = speechText[characterIndex - 2] ?? '';
      if (/\S/.test(currentCharacter) && (!previousCharacter || /\s/.test(previousCharacter))) {
        playTalkSoundEffect();
      }

      if (characterIndex >= speechText.length) {
        clearInterval(typeInterval);
        Animated.timing(descriptionOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      }
    }, 32);

    return () => clearInterval(typeInterval);
  }, [descriptionOpacity, playTalkSoundEffect, speechText, visible]);

  const finishTutorial = useCallback(async () => {
    if (isFinishing) return;
    setIsFinishing(true);
    try {
      await onDismiss();
    } catch (error) {
      console.error('Could not close tutorial:', error);
    } finally {
      setStepIndex(0);
      setIsFinishing(false);
    }
  }, [isFinishing, onDismiss]);

  const goToNextStep = () => {
    if (isLastStep) {
      void finishTutorial();
      return;
    }
    setStepIndex((current) => Math.min(current + 1, TUTORIAL_STEPS.length - 1));
  };

  const catTranslateY = catFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });
  const speechScale = speechPop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });

  return (
    visible ? (
      <View
        pointerEvents="box-none"
        style={[styles.overlay, { bottom: bottomOffset }]}
      >
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={() => undefined}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.guidePanel, isSmallScreen && styles.guidePanelSmall]}>
          <Animated.View
            accessibilityLabel="Mochi the cat"
            style={[
              styles.catStage,
              isSmallScreen && styles.catStageSmall,
              { transform: [{ translateY: catTranslateY }] },
            ]}
          >
            <PixelCat frame={walkFrame} size={isSmallScreen ? 64 : 112} />
          </Animated.View>

          <View style={styles.guideContent}>
            <View style={styles.header}>
              <Text style={styles.guideLabel}>Mochi's little guide</Text>
              <TouchableOpacity
                onPress={() => void finishTutorial()}
                disabled={isFinishing}
                accessibilityRole="button"
                accessibilityLabel={t('Skip tutorial')}
                style={styles.closeButton}
              >
                <X size={16} color={Colors.neutral[600]} />
              </TouchableOpacity>
            </View>

            <Animated.View
              style={[
                styles.speechBubble,
                { opacity: speechPop, transform: [{ scale: speechScale }] },
              ]}
            >
              <Text style={styles.title}>{step.title}</Text>
              <Text
                accessibilityLabel={speechText}
                style={[styles.speechText, isSmallScreen && styles.speechTextSmall]}
              >
                {speechText.slice(0, typedCharacters)}
                {typedCharacters < speechText.length ? '▌' : ''}
              </Text>
              <Animated.View style={{ opacity: descriptionOpacity }}>
                <Text style={[styles.description, isSmallScreen && styles.descriptionSmall]}>
                  {step.description}
                </Text>
              </Animated.View>
              <View style={styles.speechBubbleTail} />
            </Animated.View>

            <View style={styles.footer}>
              <View
                style={styles.progress}
                accessibilityLabel={`${t('Tutorial step')} ${stepIndex + 1} ${t('of')} ${TUTORIAL_STEPS.length}`}
              >
                <Text style={styles.stepBadgeText}>
                  {stepIndex + 1}/{TUTORIAL_STEPS.length}
                </Text>
                <View style={styles.progressDots}>
                  {TUTORIAL_STEPS.map((tutorialStep, index) => (
                    <View
                      key={tutorialStep.title}
                      style={[
                        styles.progressDot,
                        index === stepIndex && styles.progressDotActive,
                      ]}
                    />
                  ))}
                </View>
              </View>
              <View style={styles.navigation}>
                <TouchableOpacity
                  onPress={() => setStepIndex((current) => Math.max(0, current - 1))}
                  disabled={stepIndex === 0 || isFinishing}
                  accessibilityRole="button"
                  accessibilityLabel={t('Previous tutorial step')}
                  style={[
                    styles.backButton,
                    (stepIndex === 0 || isFinishing) && styles.backButtonDisabled,
                  ]}
                >
                  <ChevronLeft size={16} color={Colors.primary[700]} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={goToNextStep}
                  disabled={isFinishing}
                  accessibilityRole="button"
                  style={styles.nextButton}
                >
                  <Text style={styles.nextButtonText}>
                    {isLastStep ? t("Let's go!") : t('Next')}
                  </Text>
                  {!isLastStep && <ChevronRight size={16} color={Colors.card} />}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>
    ) : null
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 1000,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.sm,
  },
  guidePanel: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    alignItems: 'center',
    padding: Layout.spacing.md,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: Colors.primary[200],
    backgroundColor: Colors.card,
    ...Layout.shadows.medium,
  },
  guidePanelSmall: {
    padding: Layout.spacing.sm,
    borderRadius: 22,
  },
  catStage: {
    width: 124,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginRight: Layout.spacing.sm,
  },
  catStageSmall: {
    width: 66,
    marginRight: Layout.spacing.xs,
  },
  guideContent: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Layout.spacing.xs,
  },
  guideLabel: {
    color: Colors.primary[700],
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  stepBadgeText: {
    color: Colors.primary[700],
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.neutral[100],
  },
  speechBubble: {
    position: 'relative',
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    backgroundColor: Colors.primary[50],
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },
  speechBubbleTail: {
    position: 'absolute',
    left: -7,
    top: 18,
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: Colors.primary[100],
  },
  speechText: {
    color: Colors.text,
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    lineHeight: 20,
  },
  speechTextSmall: {
    fontSize: 13,
    lineHeight: 18,
  },
  title: {
    color: Colors.primary[800],
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    marginBottom: 3,
  },
  description: {
    color: Colors.textSecondary,
    fontFamily: 'Nunito-Regular',
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  descriptionSmall: {
    fontSize: 12,
    lineHeight: 16,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.xs,
  },
  progressDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary[100],
  },
  progressDotActive: {
    width: 14,
    backgroundColor: Colors.primary[600],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Layout.spacing.xs,
    marginTop: Layout.spacing.sm,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.xs,
  },
  backButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    paddingHorizontal: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backButtonDisabled: {
    opacity: 0.4,
  },
  backButtonText: {
    color: Colors.primary[700],
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
  },
  nextButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: Layout.spacing.md,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.primary[600],
  },
  nextButtonText: {
    color: Colors.card,
    fontFamily: 'Nunito-Bold',
    fontSize: 13,
  },
});
