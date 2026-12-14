import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Animated,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import Text from '@/src/components/LocalizedText';
import { router } from 'expo-router';
import BaseColors from '../../constants/Colors';
import Layout from '../../constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import GameButton from '../buttons/GameButton';
import { useCompanyName } from '../../hooks/useCompanyName';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PLAYER_NAMES_KEY = '@wallnance_player_names';

export default function StartupScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const [playerNameInput, setPlayerNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [previousPlayers, setPreviousPlayers] = useState<string[]>([]);
  const [isCreatingNewPlayer, setIsCreatingNewPlayer] = useState(false);
  const { setCompanyName: setPlayerName } = useCompanyName();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    loadPreviousPlayers();
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    return () => floatLoop.stop();
  }, [fadeAnim, floatAnim, slideAnim]);

  const loadPreviousPlayers = async () => {
    try {
      const names = await AsyncStorage.getItem(PLAYER_NAMES_KEY);
      if (names) {
        setPreviousPlayers(JSON.parse(names));
      }
    } catch (error) {
      console.error('Error loading previous names:', error);
    }
  };

  const savePreviousPlayer = async (name: string) => {
    try {
      const updatedPlayers = [...new Set([name, ...previousPlayers])].slice(0, 5);
      await AsyncStorage.setItem(PLAYER_NAMES_KEY, JSON.stringify(updatedPlayers));
      setPreviousPlayers(updatedPlayers);
    } catch (error) {
      console.error('Error saving previous names:', error);
    }
  };
  
  const handleStartGame = async () => {
    const name = playerNameInput.trim();
    if (!name) {
      setNameError('Please enter a player name');
      return;
    }

    if (name.length < 3) {
      setNameError('Player name must be at least 3 characters');
      return;
    }

    setNameError('');
    try {
      // Removed await AsyncStorage.clear(); to prevent wiping all app state
      await setPlayerName(name);
      await savePreviousPlayer(name);
      const newGameData = {
        coins: 1000000,
        playerName: name,
      };
      await AsyncStorage.setItem('gameData', JSON.stringify(newGameData));
      router.replace('/(tabs)');
    } catch {
      setNameError('Failed to save player name. Please try again.');
    }
  };

  const handleSelectPreviousPlayer = async (name: string) => {
    try {
      await setPlayerName(name);
      await savePreviousPlayer(name);
      const existingGameData = await AsyncStorage.getItem('gameData');
      if (!existingGameData) {
        const defaultData = {
          coins: 1000000,
          playerName: name,
          portfolio: {},
        };
        await AsyncStorage.setItem('gameData', JSON.stringify(defaultData));
      }
      router.replace('/(tabs)');
    } catch {
      setNameError('Failed to select player. Please try again.');
    }
  };
  
  const handlePlayerNameChange = (text: string) => {
    setPlayerNameInput(text);
    if (nameError && text.trim().length >= 3) {
      setNameError('');
    }
  };
  
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View 
          style={[
            styles.content,
            { 
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <View style={styles.heroCard}>
            <View style={styles.heroTag}>
              <Text style={styles.heroTagText}>A COZY LITTLE MARKET ADVENTURE</Text>
            </View>
            <View style={styles.heroTop}>
              <View style={styles.heroCopy}>
                <Text style={styles.logoTitle}>WALLNANCE</Text>
                <Text style={styles.logoSubtitle}>TYCOON</Text>
              </View>
              <Animated.View
                style={[
                  styles.heroMascot,
                  {
                    transform: [{
                      translateY: floatAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -8],
                      }),
                    }],
                  },
                ]}
              >
                <Text style={styles.heroMascotText}>🏡</Text>
              </Animated.View>
            </View>
            <Text style={styles.subtitle}>Grow a tiny trading desk into a thriving empire.</Text>
            <View style={styles.gardenRow}>
              <Text style={styles.gardenEmoji}>🌱</Text>
              <Text style={styles.gardenEmoji}>🪙</Text>
              <Text style={styles.gardenEmoji}>🍯</Text>
              <Text style={styles.gardenEmoji}>🌼</Text>
            </View>
          </View>
          
          {previousPlayers.length > 0 && !isCreatingNewPlayer && (
            <View style={styles.previousNamesContainer}>
              <Text style={styles.previousNamesTitle}>Welcome back, tycoon</Text>
              <Text style={styles.previousNamesHint}>Choose a saved player to continue.</Text>
              {previousPlayers.map((name, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.previousNameButton}
                  onPress={() => handleSelectPreviousPlayer(name)}
                >
                  <Text style={styles.previousNameText}>{name}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.newPlayerButton}
                onPress={() => setIsCreatingNewPlayer(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.newPlayerButtonText}>＋ Start a new town</Text>
              </TouchableOpacity>
            </View>
          )}
          
          {(previousPlayers.length === 0 || isCreatingNewPlayer) && (
            <View style={styles.playerForm}>
              {previousPlayers.length > 0 && (
                <TouchableOpacity
                  onPress={() => setIsCreatingNewPlayer(false)}
                  style={styles.backButton}
                  activeOpacity={0.75}
                >
                  <Text style={styles.backButtonText}>← Back to saved players</Text>
                </TouchableOpacity>
              )}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>What should we call you?</Text>
                <Text style={styles.inputHint}>Pick a name for your new market adventure.</Text>
                <TextInput
                  style={[styles.input, nameError ? styles.inputError : null]}
                  placeholder="e.g. Maple Market"
                  placeholderTextColor={Colors.neutral[400]}
                  value={playerNameInput}
                  onChangeText={handlePlayerNameChange}
                  maxLength={25}
                  autoCapitalize="words"
                />
                {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
              </View>

              <View style={styles.buttonContainer}>
                <GameButton
                  title="🌱  Start my town"
                  onPress={handleStartGame}
                  style={styles.startButton}
                  textStyle={styles.startButtonText}
                />
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Layout.spacing.lg,
    paddingVertical: Layout.spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    overflow: 'hidden',
    ...Layout.shadows.medium,
  },
  heroTag: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.secondary[100],
    borderRadius: Layout.borderRadius.pill,
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.xs,
    marginBottom: Layout.spacing.md,
  },
  heroTagText: {
    fontFamily: 'Nunito-Bold',
    color: Colors.secondary[700],
    fontSize: 10,
    letterSpacing: 1,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCopy: { flex: 1 },
  heroMascot: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary[50],
    borderRadius: 26,
    marginLeft: Layout.spacing.md,
  },
  heroMascotText: { fontSize: 43 },
  gardenRow: {
    flexDirection: 'row',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.md,
  },
  gardenEmoji: {
    fontSize: 21,
    width: 38,
    height: 38,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: Colors.background,
    borderRadius: 14,
    overflow: 'hidden',
  },
  playerForm: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  subtitle: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 23,
    marginTop: Layout.spacing.sm,
  },
  previousNamesHint: {
    fontFamily: 'Nunito-Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    marginTop: -Layout.spacing.xs,
    marginBottom: Layout.spacing.md,
  },
  previousNamesContainer: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  previousNamesTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.text,
    marginBottom: Layout.spacing.md,
    textAlign: 'center',
  },
  previousNameButton: {
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previousNameText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.text,
    textAlign: 'center',
  },
  newPlayerButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.accent[100],
    marginTop: Layout.spacing.sm,
  },
  newPlayerButtonText: {
    fontFamily: 'Nunito-Bold',
    color: Colors.primary[700],
    fontSize: 14,
  },
  backButton: { alignSelf: 'flex-start', marginBottom: Layout.spacing.md },
  backButtonText: {
    fontFamily: 'Nunito-SemiBold',
    color: Colors.primary[600],
    fontSize: 13,
  },
  inputContainer: {
    width: '100%',
    marginBottom: Layout.spacing.lg,
  },
  inputLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 17,
    color: Colors.text,
    marginBottom: Layout.spacing.sm,
  },
  inputHint: {
    fontFamily: 'Nunito-Regular',
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.md,
  },
  input: {
    fontFamily: 'Nunito-Regular',
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.md,
    fontSize: 16,
    color: Colors.text,
    ...Layout.shadows.small,
  },
  inputError: {
    borderColor: Colors.error[400],
  },
  errorText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.error[600],
    marginTop: Layout.spacing.xs,
  },
  buttonContainer: {
    width: '100%',
    gap: Layout.spacing.md,
  },
  startButton: {
    backgroundColor: Colors.primary[600],
  },
  startButtonText: {
    color: '#FFFCF5',
  },
  logoTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 31,
    color: Colors.primary[700],
    letterSpacing: 1.2,
  },
  logoSubtitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.secondary[600],
    letterSpacing: 3,
  }
});