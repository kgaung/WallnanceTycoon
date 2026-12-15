import { useState } from 'react';
import { useCompanyName } from '@/src/hooks/useCompanyName';
import AsyncStorage from '@/utils/playerStorage';
import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions, Switch, Alert, Modal, Pressable } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { Volume2, Music, Bell, RefreshCw, Shield, FileText, BookOpen, Users, Vibrate, Moon, Globe, Save } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSettings } from '@/src/hooks/settings/useSettings';
import { useTranslation } from '@/src/hooks/settings/translations';
import { useMusicControl } from '@/src/components/AudioProvider';
import { useTycoonTutorial } from '@/src/components/tutorial/TycoonTutorial';
import { PROFILE_AVATAR_KEY, PROFILE_BORDER_STORAGE_KEY, SHOP_OWNED_STORAGE_KEY } from '@/src/constants/cosmeticShop';
import { setActivePlayerAvatar } from '@/utils/playerProfiles';
import { reloadPlayerApplication } from '@/utils/playerStorage';

const PLAYER_PROGRESS_KEYS = new Set([
  '@wallnance_balance', '@wallnance_portfolio', '@wallnance_last_update', '@wallnance_player_stats',
  '@wallnance_transactions', '@wallnance_wlc_balance', '@wallnance_applied_currency_rewards',
  '@wallnance_learning', '@wallnance_quests', '@wallnance_challenges', '@wallnance_streak',
  '@wallnance_lessons_completed', '@wallnance_achievements', '@wallnance_rewards_system',
  '@wallnance_last_visit', '@wallnance_events_count', SHOP_OWNED_STORAGE_KEY,
  '@wallnance_player_avatar', '@wallnance_player_border', 'gameData', 'gameState',
]);

export default function SettingsScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;

  const { setCompanyName: setUsername } = useCompanyName();
  const { settings, updateSetting, resetSettings } = useSettings();
  const t = useTranslation();
  const setMusicEnabled = useMusicControl();
  const openTutorial = useTycoonTutorial((state) => state.openTutorial);
  const [resetDialog, setResetDialog] = useState<'progress' | 'settings' | null>(null);
  const [resetComplete, setResetComplete] = useState(false);
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const openResetDialog = (kind: 'progress' | 'settings') => {
    setResetComplete(false);
    setResetError('');
    setResetDialog(kind);
  };

  const confirmReset = async () => {
    if (!resetDialog || isResetting) return;
    setIsResetting(true);
    setResetError('');
    try {
      if (resetDialog === 'settings') {
        await resetSettings();
      } else {
        const keys = await AsyncStorage.getAllKeys();
        const gameKeys = keys.filter(key => PLAYER_PROGRESS_KEYS.has(key) || key.startsWith('@wallnance_winter_festival_'));
        await AsyncStorage.multiRemove(gameKeys);
        await AsyncStorage.multiSet([
          [PROFILE_AVATAR_KEY, 'mina'],
          [PROFILE_BORDER_STORAGE_KEY, 'none'],
        ]);
        await setActivePlayerAvatar('mina');
      }
      setResetComplete(true);
    } catch (error) {
      console.error('Could not reset player data:', error);
      setResetError(resetDialog === 'progress' ? 'Could not reset progress. Please try again.' : 'Could not reset settings. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  const persistSetting = async <K extends keyof typeof settings>(
    key: K,
    value: (typeof settings)[K]
  ) => {
    try {
      await updateSetting(key, value);
      return true;
    } catch {
      Alert.alert(t('Error'), t('Unable to save this setting. Please try again.'));
      return false;
    }
  };

  const toggleSwitch = (key: keyof typeof settings, value: boolean) => {
    void persistSetting(key, value);
  };

  const toggleMusic = (value: boolean) => {
    setMusicEnabled(value);
    void persistSetting('musicEnabled', value).then((saved) => {
      if (!saved) setMusicEnabled(settings.musicEnabled);
    });
  };

  const handleResetSettings = () => {
    openResetDialog('settings');
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <View style={[styles.header, isSmallScreen && styles.headerSmall]}>
          <Text style={[styles.title, isSmallScreen && styles.titleSmall]}>Settings</Text>
          <Text style={[styles.subtitle, isSmallScreen && styles.subtitleSmall]}>
            Customize your experience
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.howToPlayButton, isSmallScreen && styles.howToPlayButtonSmall]}
          onPress={openTutorial}
        >
          <View style={styles.howToPlayContent}>
            <BookOpen size={isSmallScreen ? 20 : 24} color={Colors.primary[600]} />
            <View style={styles.howToPlayText}>
              <Text style={[styles.howToPlayTitle, isSmallScreen && styles.howToPlayTitleSmall]}>
                How to Play
              </Text>
              <Text style={[styles.howToPlaySubtitle, isSmallScreen && styles.howToPlaySubtitleSmall]}>
                Meet Mochi and learn the basics
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Audio Settings
          </Text>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Volume2 size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Sound Effects
              </Text>
            </View>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(value) => toggleSwitch('soundEnabled', value)}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.soundEnabled ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Music size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Background Music
              </Text>
            </View>
            <Switch
              value={settings.musicEnabled}
              onValueChange={toggleMusic}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.musicEnabled ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Notifications & Feedback
          </Text>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Bell size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Notifications
              </Text>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={(value) => toggleSwitch('notificationsEnabled', value)}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.notificationsEnabled ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Vibrate size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Haptic Feedback
              </Text>
            </View>
            <Switch
              value={settings.hapticFeedback}
              onValueChange={(value) => toggleSwitch('hapticFeedback', value)}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.hapticFeedback ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Gameplay Settings
          </Text>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Users size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Competitor AI Difficulty
              </Text>
            </View>
            <Text style={[styles.settingValue, isSmallScreen && styles.settingValueSmall]}>
              Coming Soon
            </Text>
          </View>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Save size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Auto-Save Progress
              </Text>
            </View>
            <Switch
              value={settings.autoSave}
              onValueChange={(value) => toggleSwitch('autoSave', value)}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.autoSave ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Display Settings
          </Text>

          <View style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}>
            <View style={styles.settingLeft}>
              <Moon size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Dark Mode
              </Text>
            </View>
            <Switch
              value={settings.darkMode}
              onValueChange={(value) => toggleSwitch('darkMode', value)}
              trackColor={{ false: Colors.neutral[300], true: Colors.primary[400] }}
              thumbColor={settings.darkMode ? Colors.primary[600] : Colors.neutral[100]}
            />
          </View>

          <TouchableOpacity
            style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}
            onPress={() => {
              const languages: Array<'en' | 'es' | 'fr' | 'my'> = ['en', 'es', 'fr', 'my'];
              const currentIndex = languages.indexOf(settings.language);
              const nextLang = languages[(currentIndex + 1) % languages.length];
              void persistSetting('language', nextLang);
            }}
          >
            <View style={styles.settingLeft}>
              <Globe size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Language
              </Text>
            </View>
            <Text style={[styles.settingValue, isSmallScreen && styles.settingValueSmall]}>
              {settings.language === 'en'
                ? 'English'
                : settings.language === 'es'
                  ? 'Español'
                  : settings.language === 'fr'
                    ? 'Français'
                    : 'မြန်မာ'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Account
          </Text>

          <TouchableOpacity
            style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}
            onPress={() => openResetDialog('progress')}
          >
            <View style={styles.settingLeft}>
              <RefreshCw size={isSmallScreen ? 16 : 20} color={Colors.error[600]} />
              <Text style={[styles.settingLabel, { color: Colors.error[600] }, isSmallScreen && styles.settingLabelSmall]}>
                Reset Progress
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}
            onPress={handleResetSettings}
          >
            <View style={styles.settingLeft}>
              <RefreshCw size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Reset Settings
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
            Legal
          </Text>

          <TouchableOpacity style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]} onPress={() => router.push('/privacy')}>
            <View style={styles.settingLeft}>
              <Shield size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Privacy Policy
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]} onPress={() => router.push('/terms')}>
            <View style={styles.settingLeft}>
              <FileText size={isSmallScreen ? 16 : 20} color={Colors.neutral[600]} />
              <Text style={[styles.settingLabel, isSmallScreen && styles.settingLabelSmall]}>
                Terms of Service
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={[styles.settingsSection, isSmallScreen && styles.settingsSectionSmall]}>
          <TouchableOpacity
            style={[styles.settingItem, isSmallScreen && styles.settingItemSmall]}
            onPress={() => {
              (async () => {
                try {
                  await AsyncStorage.removeItem('profileName');
                  await AsyncStorage.removeItem('gameState');
                  await setUsername('');
                  router.replace('/login');
                } catch (error) {
                  console.error('Logout error:', error);
                }
              })();
            }}
          >
            <View style={styles.settingLeft}>
              <Text style={[styles.settingLabel, { color: Colors.error[600] }, isSmallScreen && styles.settingLabelSmall]}>
                Logout
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={[styles.versionContainer, isSmallScreen && styles.versionContainerSmall]}>
          <Text style={[styles.versionText, isSmallScreen && styles.versionTextSmall]}>
            Version 1.10.0
          </Text>
        </View>
      </ScrollView>
      <Modal visible={Boolean(resetDialog)} transparent animationType="fade" onRequestClose={() => !isResetting && setResetDialog(null)}>
        <View style={styles.resetModalBackdrop}>
          <View style={styles.resetModalCard}>
            <Text style={styles.resetModalTitle}>
              {resetComplete ? (resetDialog === 'progress' ? 'Fresh start!' : 'Settings refreshed!') : (resetDialog === 'progress' ? 'Reset this town?' : 'Reset your settings?')}
            </Text>
            <Text style={styles.resetModalBody}>
              {resetComplete
                ? (resetDialog === 'progress' ? 'Your wallet, lessons, rewards, and owned cosmetics are reset. Your name and settings are safe.' : 'Your preferences are back to their defaults. Your game progress is safe.')
                : (resetDialog === 'progress'
                  ? 'This clears this player’s cash, portfolio, WLC, lessons, challenges, rewards, achievements, event progress, and owned cosmetics. Your name and settings stay; other player profiles and shared market prices are untouched.'
                  : 'This restores audio, language, theme, notifications, and gameplay preferences. Your wallet, lessons, rewards, and cosmetics stay right where they are.')}
            </Text>
            {resetError ? <Text accessibilityRole="alert" style={styles.resetError}>{resetError}</Text> : null}
            <View style={styles.resetModalActions}>
              {!resetComplete ? (
                <>
                  <Pressable accessibilityRole="button" disabled={isResetting} onPress={() => setResetDialog(null)} style={styles.resetCancelButton}>
                    <Text style={styles.resetCancelText}>{t('Cancel')}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={isResetting} onPress={() => void confirmReset()} style={styles.resetConfirmButton}>
                    <Text style={styles.resetConfirmText}>{isResetting ? 'Resetting…' : t('Reset')}</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => {
                  const shouldReload = resetDialog === 'progress';
                  setResetDialog(null);
                  if (shouldReload) void reloadPlayerApplication();
                }} style={styles.resetConfirmButton}>
                  <Text style={styles.resetConfirmText}>{resetDialog === 'progress' ? 'Reload town' : 'Done'}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  contentContainer: {
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.xxl,
  },
  header: {
    marginBottom: Layout.spacing.xl,
    marginTop: Layout.spacing.xl,
  },
  headerSmall: {
    marginBottom: Layout.spacing.lg,
    marginTop: Layout.spacing.lg,
  },
  title: {
    fontFamily: 'Nunito-Bold',
    fontSize: 32,
    color: Colors.primary[700],
    marginBottom: Layout.spacing.xs,
  },
  titleSmall: {
    fontSize: 24,
  },
  subtitle: {
    fontFamily: 'Nunito-Regular',
    fontSize: 18,
    color: Colors.neutral[600],
  },
  subtitleSmall: {
    fontSize: 14,
  },
  howToPlayButton: {
    backgroundColor: Colors.primary[50],
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.xl,
    borderWidth: 2,
    borderColor: Colors.primary[200],
    ...Layout.shadows.small,
  },
  howToPlayButtonSmall: {
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
  },
  howToPlayContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  howToPlayText: {
    flex: 1,
  },
  howToPlayTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.primary[700],
    marginBottom: 2,
  },
  howToPlayTitleSmall: {
    fontSize: 16,
  },
  howToPlaySubtitle: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.primary[600],
  },
  howToPlaySubtitleSmall: {
    fontSize: 12,
  },
  settingsSection: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  settingsSectionSmall: {
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.md,
  },
  sectionTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.primary[600],
    marginBottom: Layout.spacing.md,
  },
  sectionTitleSmall: {
    fontSize: 16,
    marginBottom: Layout.spacing.sm,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  settingItemSmall: {
    paddingVertical: Layout.spacing.sm,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
    flex: 1,
  },
  settingLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 16,
    color: Colors.neutral[700],
  },
  settingLabelSmall: {
    fontSize: 14,
  },
  settingValue: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.secondary[500],
  },
  settingValueSmall: {
    fontSize: 14,
  },
  versionContainer: {
    alignItems: 'center',
    marginTop: Layout.spacing.lg,
    marginBottom: Layout.spacing.xl,
  },
  versionContainerSmall: {
    marginTop: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
  },
  versionText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[400],
  },
  versionTextSmall: {
    fontSize: 12,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: Layout.spacing.lg,
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    maxHeight: '100%',
    width: '90%',
    maxWidth: 450,
    alignSelf: 'center',
    padding: Layout.spacing.lg,
    ...Layout.shadows.large,
  },
  modalContentSmall: {
    width: '95%',
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
  },
  modalTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 24,
    color: Colors.primary[700],
    textAlign: 'center',
    marginBottom: Layout.spacing.lg,
  },
  modalTitleSmall: {
    fontSize: 20,
    marginBottom: Layout.spacing.md,
  },
  inputContainer: {
    backgroundColor: Colors.neutral[100],
    borderRadius: 8,
    padding: 12,
    marginTop: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    width: '90%',
    alignSelf: 'center',
  },
  inputContainerSmall: {
    padding: 8,
    marginTop: Layout.spacing.md,
    marginBottom: Layout.spacing.md,
  },
  input: {
    fontSize: 16,
    color: Colors.neutral[800],
    textAlign: 'center',
    paddingVertical: 6,
  },
  inputSmall: {
    fontSize: 14,
    paddingVertical: 4,
  },
  saveButton: {
    marginTop: Layout.spacing.lg,
    paddingVertical: 10,
    borderRadius: 6,
    width: '100%',
    alignSelf: 'center',
  },
  saveButtonSmall: {
    marginTop: Layout.spacing.md,
    paddingVertical: 8,
  },
  saveButtonText: {
    fontSize: 16,
  },
  saveButtonTextSmall: {
    fontSize: 14,
  },
  resetModalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Layout.spacing.lg, backgroundColor: 'rgba(26, 24, 21, 0.56)' },
  resetModalCard: { width: '100%', maxWidth: 430, padding: Layout.spacing.lg, borderRadius: Layout.borderRadius.lg, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, ...Layout.shadows.large },
  resetModalTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 20 },
  resetModalBody: { marginTop: Layout.spacing.sm, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 13, lineHeight: 20 },
  resetError: { marginTop: Layout.spacing.sm, color: Colors.error[700], fontFamily: 'Nunito-SemiBold', fontSize: 12 },
  resetModalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Layout.spacing.sm, marginTop: Layout.spacing.lg },
  resetCancelButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: Layout.spacing.md, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.background },
  resetCancelText: { color: Colors.textSecondary, fontFamily: 'Nunito-Bold', fontSize: 12 },
  resetConfirmButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: Layout.spacing.lg, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.primary[700] },
  resetConfirmText: { color: '#FFFFFF', fontFamily: 'Nunito-Bold', fontSize: 12 },
});
