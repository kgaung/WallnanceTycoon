import React, { useCallback, useState } from 'react';
import AsyncStorage from '@/utils/playerStorage';
import { useFocusEffect } from '@react-navigation/native';
import { View, StyleSheet, ScrollView, TouchableOpacity, Pressable, Modal, TextInput, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Text from '@/src/components/LocalizedText';
import { User, Trophy, TrendingUp, BookOpen, Calendar, Award, Target, Pencil, X } from 'lucide-react-native';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useAchievements } from '@/src/hooks/useAchievements';
import { useLearningSystem } from '@/src/hooks/useLearningSystem';
import { useCompanyName } from '@/src/hooks/useCompanyName';
import PixelInvestorCharacter, { PIXEL_INVESTORS } from '@/src/components/market/PixelInvestorCharacter';
import SeasonalShopAvatar, { type SeasonalShopAvatarId } from '@/src/components/profile/SeasonalShopAvatar';
import { PROFILE_AVATAR_KEY, PROFILE_BORDER_STORAGE_KEY, SHOP_COSMETICS, SHOP_OWNED_STORAGE_KEY } from '@/src/constants/cosmeticShop';
import { setActivePlayerAvatar } from '@/utils/playerProfiles';
import { useSettings } from '@/src/hooks/settings/useSettings';
import MochiAccent from '@/src/components/branding/MochiAccent';

export default function ProfileScreen() {
  const router = useRouter();
  const { settings, updateSetting } = useSettings();
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;
  const isNarrowScreen = width < 360;
  const isTablet = width >= 768;
  
  const { balance, portfolio, playerStats, getEquityValue } = usePlayerFinances();
  const { achievements, unlockedCount, getProgressPercentage } = useAchievements();
  const { totalLessonsCompleted, streakDays, totalPoints, getCompletedQuests } = useLearningSystem();
  const { companyName, setCompanyName, error: companyNameError } = useCompanyName();
  
  const [selectedTab, setSelectedTab] = useState<'overview' | 'achievements' | 'stats' | 'badges'>('overview');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileEditError, setProfileEditError] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('mina');
  const [draftAvatar, setDraftAvatar] = useState('mina');
  const [profileBorder, setProfileBorder] = useState('none');
  const [draftBorder, setDraftBorder] = useState('none');
  const [draftTheme, setDraftTheme] = useState(settings.gameTheme);
  const [ownedCosmetics, setOwnedCosmetics] = useState<string[]>([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(PROFILE_AVATAR_KEY),
      AsyncStorage.getItem(PROFILE_BORDER_STORAGE_KEY),
      AsyncStorage.getItem(SHOP_OWNED_STORAGE_KEY),
    ]).then(([storedAvatar, storedBorder, storedOwned]) => {
      if (!active) return;
      setProfileAvatar(storedAvatar || 'mina');
      setProfileBorder(storedBorder || 'none');
      if (storedOwned) {
        const parsed: unknown = JSON.parse(storedOwned);
        if (Array.isArray(parsed)) {
          setOwnedCosmetics(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
    }).catch((error) => console.error('Could not load profile cosmetics:', error));
    return () => { active = false; };
  }, []));

  const calculateLevel = () => {
    const baseXP = 1000;
    const level = Math.floor(totalPoints / baseXP) + 1;
    const currentLevelXP = totalPoints % baseXP;
    const nextLevelXP = baseXP;
    return { level, currentLevelXP, nextLevelXP };
  };

  const { level, currentLevelXP, nextLevelXP } = calculateLevel();

  const portfolioValue = getEquityValue();

  const totalAssets = Object.keys(portfolio).length;

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return Colors.neutral[500];
      case 'rare': return Colors.primary[500];
      case 'epic': return Colors.accent[500];
      case 'legendary': return Colors.warning[500];
      default: return Colors.neutral[500];
    }
  };

  const StatCard = ({ icon: Icon, label, value, color = Colors.primary[600] }: any) => (
    <View style={[styles.statCard, isSmallScreen && styles.statCardSmall]}>
      <Icon size={isSmallScreen ? 20 : 24} color={color} />
      <Text style={[styles.statValue, isSmallScreen && styles.statValueSmall]}>{value}</Text>
      <Text style={[styles.statLabel, isSmallScreen && styles.statLabelSmall]}>{label}</Text>
    </View>
  );

  const openProfileEditor = () => {
    setProfileNameInput(companyName ?? '');
    setDraftAvatar(profileAvatar);
    setDraftBorder(profileBorder);
    setDraftTheme(settings.gameTheme);
    setProfileEditError('');
    setIsEditingProfile(true);
  };

  const saveProfileName = async () => {
    const trimmedName = profileNameInput.trim();
    if (trimmedName.length < 3) {
      setProfileEditError('Please enter at least 3 characters.');
      return;
    }

    const saved = await setCompanyName(trimmedName);
    if (saved) {
      try {
        await AsyncStorage.multiSet([
          [PROFILE_AVATAR_KEY, draftAvatar],
          [PROFILE_BORDER_STORAGE_KEY, draftBorder],
        ]);
        await setActivePlayerAvatar(draftAvatar);
        await updateSetting('gameTheme', draftTheme);
        setProfileAvatar(draftAvatar);
        setProfileBorder(draftBorder);
        setProfileEditError('');
        setIsEditingProfile(false);
      } catch (error) {
        console.error('Could not save profile avatar:', error);
        setProfileEditError('Could not save your avatar. Please try again.');
      }
    } else {
      setProfileEditError('Could not save your profile name. Please try again.');
    }
  };

  const seasonalAvatarOptions = SHOP_COSMETICS
    .filter((item) => item.category === 'avatar' && ownedCosmetics.includes(item.id) && item.avatarId)
    .map((item) => ({ id: item.avatarId!, name: item.name }));
  const avatarOptions = [
    ...PIXEL_INVESTORS.map((avatar) => ({ id: avatar.id, name: avatar.name })),
    ...seasonalAvatarOptions,
  ];
  const renderProfileAvatar = (avatarId: string, size: number, animated = false) => {
    if (avatarId === 'seasonal_snow_mochi' || avatarId === 'seasonal_gingerbread') {
      return <SeasonalShopAvatar avatarId={avatarId as SeasonalShopAvatarId} size={size} />;
    }
    const investor = PIXEL_INVESTORS.find((avatar) => avatar.id === avatarId) ?? PIXEL_INVESTORS[0];
    return <PixelInvestorCharacter animated={animated} palette={investor.palette} />;
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {/* Profile Header */}
        <View style={[
          styles.profileHeader,
          isSmallScreen && styles.profileHeaderSmall,
          isNarrowScreen && styles.profileHeaderNarrow,
        ]}>
          <View style={[
            styles.avatarContainer,
            isSmallScreen && styles.avatarContainerSmall,
            isNarrowScreen && styles.avatarContainerNarrow,
            profileBorder === 'frosted' && styles.frostedProfileBorder,
          ]}>
            {renderProfileAvatar(profileAvatar, isSmallScreen ? 52 : 64)}
          </View>
          <View style={[styles.profileInfo, isNarrowScreen && styles.profileInfoNarrow]}>
            <Text style={[
              styles.username,
              isSmallScreen && styles.usernameSmall,
              isNarrowScreen && styles.profileTextCentered,
            ]}>
              {companyName || 'Trader'}
            </Text>
            <Text style={[
              styles.level,
              isSmallScreen && styles.levelSmall,
              isNarrowScreen && styles.profileTextCentered,
            ]}>
              Level {level} • {totalPoints} Points
            </Text>
            <Text style={[
              styles.cashBalance,
              isNarrowScreen && styles.profileTextCentered,
            ]}>
              Cash · ${balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </Text>
            <View style={[styles.xpBar, isSmallScreen && styles.xpBarSmall]}>
              <View 
                style={[
                  styles.xpFill, 
                  { width: `${(currentLevelXP / nextLevelXP) * 100}%` }
                ]} 
              />
            </View>
            <Text style={[
              styles.xpText,
              isSmallScreen && styles.xpTextSmall,
              isNarrowScreen && styles.profileTextCentered,
            ]}>
              {currentLevelXP}/{nextLevelXP} XP to next level
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile name"
            onPress={openProfileEditor}
            style={[
              styles.editProfileButton,
              isNarrowScreen && styles.editProfileButtonNarrow,
            ]}
          >
            <Pencil size={15} color={Colors.primary[700]} />
            <Text style={styles.editProfileButtonText}>Edit</Text>
          </Pressable>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Open Mochi's Cozy Shop" onPress={() => router.push('/shop')} style={styles.shopBanner}>
          <View style={styles.shopBannerIcon}><MochiAccent size={40} /></View>
          <View style={styles.shopBannerCopy}>
            <Text style={styles.shopBannerTitle}>Mochi’s Cozy Shop</Text>
            <Text style={styles.shopBannerSubtitle}>Browse avatars, frames & themes · Spend WLC</Text>
          </View>
          <Text style={styles.shopBannerArrow}>›</Text>
        </Pressable>

        {/* Tab Navigation */}
        <View style={[styles.tabContainer, isSmallScreen && styles.tabContainerSmall]}>
          {[
            { key: 'overview', label: 'Overview', shortLabel: 'Home', icon: User },
            { key: 'achievements', label: 'Achievements', shortLabel: 'Awards', icon: Trophy },
            { key: 'stats', label: 'Stats', shortLabel: 'Stats', icon: TrendingUp },
            { key: 'badges', label: 'Badges', shortLabel: 'Badges', icon: Award },
          ].map(({ key, label, shortLabel, icon: Icon }) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.tab,
                selectedTab === key && styles.activeTab,
                isSmallScreen && styles.tabSmall
              ]}
              onPress={() => setSelectedTab(key as any)}
            >
              <Icon size={isSmallScreen ? 16 : 20} color={
                selectedTab === key ? Colors.primary[600] : Colors.neutral[400]
              } />
              <Text style={[
                styles.tabText,
                selectedTab === key && styles.activeTabText,
                isSmallScreen && styles.tabTextSmall
              ]}>
                {isSmallScreen ? shortLabel : label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        {selectedTab === 'overview' && (
          <View style={styles.tabContent}>
            {/* Quick Stats */}
            <View style={[styles.statsGrid, isSmallScreen && styles.statsGridSmall]}>
              <StatCard 
                icon={TrendingUp} 
                label="Portfolio Value" 
                value={`$${portfolioValue.toLocaleString()}`}
                color={Colors.success[600]}
              />
              <StatCard 
                icon={Target} 
                label="Total Assets" 
                value={totalAssets}
                color={Colors.primary[600]}
              />
              <StatCard 
                icon={BookOpen} 
                label="Lessons Done" 
                value={totalLessonsCompleted}
                color={Colors.accent[600]}
              />
              <StatCard 
                icon={Calendar} 
                label="Streak Days" 
                value={streakDays}
                color={Colors.warning[600]}
              />
            </View>

            {/* Recent Activity */}
            <View style={[styles.section, isSmallScreen && styles.sectionSmall]}>
              <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
                📈 Recent Activity
              </Text>
              <View style={[styles.activityCard, isSmallScreen && styles.activityCardSmall]}>
                {playerStats.transactions.slice(0, 4).map((transaction) => (
                  <View key={transaction.id} style={styles.activityRow}>
                    <Text style={[styles.activityText, isSmallScreen && styles.activityTextSmall]}>
                      {transaction.type === 'buy' ? 'Bought' : 'Sold'} {transaction.coinName}
                    </Text>
                    <Text style={styles.activityMeta}>
                      ${transaction.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} · {new Date(transaction.timestamp).toLocaleDateString()}
                    </Text>
                  </View>
                ))}
                {playerStats.transactions.length === 0 && (
                  <Text style={[styles.activityText, isSmallScreen && styles.activityTextSmall]}>
                    Your trade activity will appear here.
                  </Text>
                )}
              </View>
            </View>
          </View>
        )}

        {selectedTab === 'achievements' && (
          <View style={styles.tabContent}>
            <View style={[styles.achievementProgress, isSmallScreen && styles.achievementProgressSmall]}>
              <Text style={[styles.progressText, isSmallScreen && styles.progressTextSmall]}>
                {unlockedCount}/{achievements.length} Achievements Unlocked
              </Text>
              <Text style={[styles.progressPercentage, isSmallScreen && styles.progressPercentageSmall]}>
                {getProgressPercentage()}%
              </Text>
            </View>

            <ScrollView style={styles.achievementsList}>
              {achievements.map((achievement) => (
                <View 
                  key={achievement.id} 
                  style={[
                    styles.achievementCard,
                    !achievement.unlocked && styles.achievementCardLocked,
                    isSmallScreen && styles.achievementCardSmall
                  ]}
                >
                  <Text style={[styles.achievementEmoji, isSmallScreen && styles.achievementEmojiSmall]}>
                    {achievement.emoji}
                  </Text>
                  <View style={styles.achievementInfo}>
                    <Text style={[
                      styles.achievementTitle,
                      !achievement.unlocked && styles.achievementTitleLocked,
                      isSmallScreen && styles.achievementTitleSmall
                    ]}>
                      {achievement.title}
                    </Text>
                    <Text style={[
                      styles.achievementDescription,
                      isSmallScreen && styles.achievementDescriptionSmall
                    ]}>
                      {achievement.description}
                    </Text>
                    <Text style={[
                      styles.achievementReward,
                      { color: getRarityColor(achievement.rarity) },
                      isSmallScreen && styles.achievementRewardSmall
                    ]}>
                      {achievement.reward.description} • {achievement.rarity}
                    </Text>
                  </View>
                  {achievement.unlocked && (
                    <View style={[styles.unlockedBadge, isSmallScreen && styles.unlockedBadgeSmall]}>
                      <Trophy size={isSmallScreen ? 16 : 20} color={Colors.warning[600]} />
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {selectedTab === 'stats' && (
          <View style={styles.tabContent}>
            <View style={[styles.statsSection, isSmallScreen && styles.statsSectionSmall]}>
              <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
                📊 Trading Statistics
              </Text>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Total Trades
                </Text>
                <Text style={[styles.statRowValue, isSmallScreen && styles.statRowValueSmall]}>
                  {playerStats.totalTrades}
                </Text>
              </View>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Win Rate
                </Text>
                <Text style={[styles.statRowValue, isSmallScreen && styles.statRowValueSmall]}>
                  {playerStats.totalTrades > 0 
                    ? `${Math.round((playerStats.profitableTrades / playerStats.totalTrades) * 100)}%`
                    : '0%'
                  }
                </Text>
              </View>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Total Profit
                </Text>
                <Text style={[
                  styles.statRowValue,
                  { color: playerStats.totalProfit >= 0 ? Colors.success[600] : Colors.error[600] },
                  isSmallScreen && styles.statRowValueSmall
                ]}>
                  ${playerStats.totalProfit.toLocaleString()}
                </Text>
              </View>
            </View>

            <View style={[styles.statsSection, isSmallScreen && styles.statsSectionSmall]}>
              <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
                🎓 Learning Statistics
              </Text>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Lessons Completed
                </Text>
                <Text style={[styles.statRowValue, isSmallScreen && styles.statRowValueSmall]}>
                  {totalLessonsCompleted}
                </Text>
              </View>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Quests Completed
                </Text>
                <Text style={[styles.statRowValue, isSmallScreen && styles.statRowValueSmall]}>
                  {getCompletedQuests().length}
                </Text>
              </View>
              <View style={[styles.statRow, isSmallScreen && styles.statRowSmall]}>
                <Text style={[styles.statRowLabel, isSmallScreen && styles.statRowLabelSmall]}>
                  Current Streak
                </Text>
                <Text style={[styles.statRowValue, isSmallScreen && styles.statRowValueSmall]}>
                  {streakDays} days
                </Text>
              </View>
            </View>
          </View>
        )}

        {selectedTab === 'badges' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
              🏆 Earned Badges
            </Text>
            <View style={[styles.badgesGrid, isSmallScreen && styles.badgesGridSmall]}>
              {achievements.filter(a => a.unlocked && a.reward.type === 'badge').map((achievement) => (
                <View key={achievement.id} style={[styles.badgeCard, isSmallScreen && styles.badgeCardSmall]}>
                  <Text style={[styles.badgeEmoji, isSmallScreen && styles.badgeEmojiSmall]}>
                    {achievement.emoji}
                  </Text>
                  <Text style={[styles.badgeTitle, isSmallScreen && styles.badgeTitleSmall]}>
                    {achievement.title}
                  </Text>
                  <Text style={[
                    styles.badgeRarity,
                    { color: getRarityColor(achievement.rarity) },
                    isSmallScreen && styles.badgeRaritySmall
                  ]}>
                    {achievement.rarity}
                  </Text>
                </View>
              ))}
              {achievements.filter(a => a.unlocked && a.reward.type === 'badge').length === 0 && (
                <Text style={[styles.noBadgesText, isSmallScreen && styles.noBadgesTextSmall]}>
                  No badges earned yet. Complete achievements to earn badges!
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={isEditingProfile}
        transparent
        animationType="fade"
        onRequestClose={() => { setIsEditingProfile(false); void updateSetting('gameTheme', settings.gameTheme); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.editModal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>PLAYER PROFILE</Text>
                <Text style={styles.modalTitle}>Edit your profile</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close profile editor"
                onPress={() => { setIsEditingProfile(false); void updateSetting('gameTheme', settings.gameTheme); }}
                style={styles.closeButton}
              >
                <X size={18} color={Colors.neutral[600]} />
              </Pressable>
            </View>
            <ScrollView style={styles.editModalBody} contentContainerStyle={styles.editModalBodyContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
            <Text style={styles.inputLabel}>Display name</Text>
            <TextInput
              value={profileNameInput}
              onChangeText={setProfileNameInput}
              placeholder="Enter your trader name"
              placeholderTextColor={Colors.neutral[400]}
              maxLength={24}
              autoFocus
              style={styles.profileNameInput}
              accessibilityLabel="Display name"
            />
            <Text style={styles.inputHint}>Your name appears across your game profile.</Text>
            <Text style={styles.inputLabel}>Choose your 2D avatar</Text>
            <View style={styles.avatarChoices}>
              {avatarOptions.map((avatar) => (
                <Pressable
                  key={avatar.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${avatar.name} avatar`}
                  accessibilityState={{ selected: draftAvatar === avatar.id }}
                  onPress={() => setDraftAvatar(avatar.id)}
                  style={[styles.avatarChoice, draftAvatar === avatar.id && styles.avatarChoiceSelected]}
                >
                  {renderProfileAvatar(avatar.id, 46)}
                  <Text style={styles.avatarChoiceName}>{avatar.name}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.inputLabel}>Profile frame preview</Text>
            <View style={[styles.profileCosmeticPreview, draftBorder === 'frosted' && styles.frostedPreview]}>
              {renderProfileAvatar(draftAvatar, 56)}
            </View>
            <View style={styles.frameChoices}>
              {[
                { id: 'none', name: 'None' },
                ...(ownedCosmetics.includes('border_frosted') ? [{ id: 'frosted', name: 'Frosted' }] : []),
              ].map((frame) => (
                <Pressable
                  key={frame.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: draftBorder === frame.id }}
                  onPress={() => setDraftBorder(frame.id)}
                  style={[styles.frameChoice, draftBorder === frame.id && styles.frameChoiceSelected]}
                >
                  <Text style={styles.avatarChoiceName}>{frame.name}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.inputLabel}>Theme preview</Text>
            <View style={styles.frameChoices}>
              {[
                { id: 'cozy', name: 'Cozy' },
                ...(ownedCosmetics.includes('theme_pine') ? [{ id: 'pine', name: 'Pine Garden' }] : []),
                ...(ownedCosmetics.includes('theme_berry') ? [{ id: 'berry', name: 'Berry Cottage' }] : []),
              ].map((theme) => (
                <Pressable
                  key={theme.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: draftTheme === theme.id }}
                  onPress={() => {
                    setDraftTheme(theme.id as typeof settings.gameTheme);
                    void updateSetting('gameTheme', theme.id as typeof settings.gameTheme);
                  }}
                  style={[styles.frameChoice, draftTheme === theme.id && styles.frameChoiceSelected]}
                ><Text style={styles.avatarChoiceName}>{theme.name}</Text></Pressable>
              ))}
            </View>
            {(profileEditError || companyNameError) ? (
              <Text style={styles.profileError}>{profileEditError || companyNameError}</Text>
            ) : null}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => { setIsEditingProfile(false); void updateSetting('gameTheme', settings.gameTheme); }} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={saveProfileName} style={styles.saveProfileButton}>
                <Text style={styles.saveProfileButtonText}>Save changes</Text>
              </Pressable>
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
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Layout.spacing.sm,
    ...Layout.shadows.medium,
  },
  profileHeaderSmall: {
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.md,
  },
  profileHeaderNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingTop: Layout.spacing.xxl,
    position: 'relative',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.lg,
  },
  frostedProfileBorder: { borderWidth: 4, borderColor: '#A8C19F' },
  avatarContainerSmall: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: Layout.spacing.md,
  },
  avatarContainerNarrow: {
    alignSelf: 'center',
    marginRight: 0,
  },
  avatarChoices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Layout.spacing.sm, marginTop: 8, marginBottom: 12 },
  avatarChoice: {
    width: '30%',
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.md,
    backgroundColor: Colors.background,
  },
  avatarChoiceSelected: { borderColor: Colors.primary[500], backgroundColor: Colors.primary[50] },
  avatarChoiceName: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 11 },
  frameChoices: { flexDirection: 'row', gap: Layout.spacing.sm, marginBottom: Layout.spacing.md },
  frameChoice: { paddingHorizontal: Layout.spacing.md, paddingVertical: Layout.spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.background },
  frameChoiceSelected: { borderColor: Colors.primary[500], backgroundColor: Colors.primary[50] },
  profileCosmeticPreview: { alignSelf: 'center', width: 76, height: 76, marginBottom: Layout.spacing.sm, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card, borderWidth: 2, borderColor: Colors.border },
  frostedPreview: { borderWidth: 5, borderColor: '#A8C19F' },
  shopBanner: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.md, marginBottom: Layout.spacing.lg, padding: Layout.spacing.md, borderRadius: Layout.borderRadius.lg, borderWidth: 1, borderColor: Colors.accent[200], backgroundColor: Colors.accent[50] },
  shopBannerIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: Layout.borderRadius.md, backgroundColor: Colors.card },
  shopBannerCopy: { flex: 1 },
  shopBannerTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 15 },
  shopBannerSubtitle: { color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 11, marginTop: 2 },
  shopBannerArrow: { color: Colors.primary[700], fontSize: 25, fontFamily: 'Nunito-Bold' },
  profileInfo: {
    flex: 1,
  },
  profileInfoNarrow: {
    width: '100%',
    flex: 0,
  },
  profileTextCentered: {
    textAlign: 'center',
  },
  username: {
    fontFamily: 'Nunito-Bold',
    fontSize: 24,
    color: Colors.primary[700],
    marginBottom: 4,
  },
  usernameSmall: {
    fontSize: 18,
  },
  level: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.neutral[600],
    marginBottom: 8,
  },
  levelSmall: {
    fontSize: 14,
    marginBottom: 6,
  },
  cashBalance: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 11,
    color: Colors.success[600],
    marginBottom: 8,
  },
  xpBar: {
    height: 8,
    backgroundColor: Colors.neutral[200],
    borderRadius: 4,
    marginBottom: 4,
  },
  xpBarSmall: {
    height: 6,
  },
  xpFill: {
    height: '100%',
    backgroundColor: Colors.primary[500],
    borderRadius: 4,
  },
  xpText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    color: Colors.neutral[500],
  },
  xpTextSmall: {
    fontSize: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    padding: 4,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  tabContainerSmall: {
    marginBottom: Layout.spacing.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: Layout.borderRadius.md,
  },
  tabSmall: {
    paddingVertical: 8,
    gap: 2,
  },
  activeTab: {
    backgroundColor: Colors.primary[50],
  },
  tabText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    color: Colors.neutral[400],
  },
  tabTextSmall: {
    fontSize: 10,
  },
  activeTabText: {
    color: Colors.primary[600],
  },
  tabContent: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
  },
  statsGridSmall: {
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    alignItems: 'center',
    ...Layout.shadows.small,
  },
  statCardSmall: {
    padding: Layout.spacing.sm,
  },
  statValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.neutral[800],
    marginVertical: 4,
  },
  statValueSmall: {
    fontSize: 16,
  },
  statLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    color: Colors.neutral[600],
    textAlign: 'center',
  },
  statLabelSmall: {
    fontSize: 10,
  },
  section: {
    marginBottom: Layout.spacing.lg,
  },
  sectionSmall: {
    marginBottom: Layout.spacing.md,
  },
  sectionTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.primary[700],
    marginBottom: Layout.spacing.md,
  },
  sectionTitleSmall: {
    fontSize: 16,
    marginBottom: Layout.spacing.sm,
  },
  activityCard: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    ...Layout.shadows.small,
  },
  activityCardSmall: {
    padding: Layout.spacing.sm,
  },
  activityText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[700],
  },
  activityRow: {
    paddingVertical: Layout.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 2,
  },
  activityMeta: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
  },
  activityTextSmall: {
    fontSize: 12,
  },
  achievementProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  achievementProgressSmall: {
    padding: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  progressText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.neutral[700],
  },
  progressTextSmall: {
    fontSize: 14,
  },
  progressPercentage: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.primary[600],
  },
  progressPercentageSmall: {
    fontSize: 16,
  },
  achievementsList: {
    flex: 1,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.sm,
    ...Layout.shadows.small,
  },
  achievementCardSmall: {
    padding: Layout.spacing.sm,
  },
  achievementCardLocked: {
    opacity: 0.6,
  },
  achievementEmoji: {
    fontSize: 32,
    marginRight: Layout.spacing.md,
  },
  achievementEmojiSmall: {
    fontSize: 24,
    marginRight: Layout.spacing.sm,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.neutral[800],
    marginBottom: 2,
  },
  achievementTitleSmall: {
    fontSize: 14,
  },
  achievementTitleLocked: {
    color: Colors.neutral[500],
  },
  achievementDescription: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[600],
    marginBottom: 4,
  },
  achievementDescriptionSmall: {
    fontSize: 12,
  },
  achievementReward: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 12,
  },
  achievementRewardSmall: {
    fontSize: 10,
  },
  unlockedBadge: {
    padding: 8,
  },
  unlockedBadgeSmall: {
    padding: 4,
  },
  statsSection: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  statsSectionSmall: {
    padding: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  statRowSmall: {
    paddingVertical: 6,
  },
  statRowLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[700],
  },
  statRowLabelSmall: {
    fontSize: 12,
  },
  statRowValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.neutral[800],
  },
  statRowValueSmall: {
    fontSize: 12,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.md,
  },
  badgesGridSmall: {
    gap: Layout.spacing.sm,
  },
  badgeCard: {
    width: '30%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    alignItems: 'center',
    ...Layout.shadows.small,
  },
  badgeCardSmall: {
    width: '45%',
    padding: Layout.spacing.sm,
  },
  badgeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  badgeEmojiSmall: {
    fontSize: 24,
    marginBottom: 4,
  },
  badgeTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: Colors.neutral[800],
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeTitleSmall: {
    fontSize: 10,
  },
  badgeRarity: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  badgeRaritySmall: {
    fontSize: 8,
  },
  noBadgesText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[500],
    textAlign: 'center',
    fontStyle: 'italic',
  },
  noBadgesTextSmall: {
    fontSize: 12,
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary[50],
    borderWidth: 1,
    borderColor: Colors.primary[100],
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  editProfileButtonNarrow: {
    position: 'absolute',
    top: Layout.spacing.sm,
    right: Layout.spacing.sm,
  },
  editProfileButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: Colors.primary[700],
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.spacing.lg,
    backgroundColor: 'rgba(20, 17, 30, 0.52)',
  },
  editModal: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '92%',
    backgroundColor: Colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    ...Layout.shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Layout.spacing.lg,
  },
  editModalBody: { flexShrink: 1 },
  editModalBodyContent: { paddingBottom: Layout.spacing.sm },
  modalEyebrow: {
    fontFamily: 'Nunito-Bold',
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.primary[600],
    marginBottom: 4,
  },
  modalTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.text,
  },
  closeButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderRadius: 17,
  },
  inputLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: Colors.neutral[700],
    marginBottom: 7,
  },
  profileNameInput: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  inputHint: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
    marginTop: 6,
  },
  profileError: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 12,
    color: Colors.error[600],
    marginTop: Layout.spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.lg,
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: Colors.background,
    borderRadius: 13,
  },
  cancelButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: Colors.neutral[700],
  },
  saveProfileButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.primary[600],
    borderRadius: 13,
  },
  saveProfileButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: '#fff',
  },
});
