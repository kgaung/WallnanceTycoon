console.log("Loading: app/(tabs)/_layout.tsx");

import { Tabs } from 'expo-router';
import { Alert, StyleSheet, View, useWindowDimensions, Platform } from 'react-native';
import Text from '@/src/components/LocalizedText';
import { SafeAreaView } from 'react-native-safe-area-context';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import {
  BookOpenText,
  CalendarHeart,
  House,
  Settings2,
  Sprout,
  UserRound,
  WalletCards,
} from 'lucide-react-native';
import { useTimeTracking } from '@/src/hooks/system/useTimeTracking';
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useTranslation } from '@/src/hooks/settings/translations';
import {
  TycoonTutorialOverlay,
  useTycoonTutorial,
} from '@/src/components/tutorial/TycoonTutorial';

const TUTORIAL_STORAGE_KEY = '@wallnance_tutorial_completed';

export default function TabLayout() {
  const t = useTranslation();
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { lastVisit } = useTimeTracking();
  const { balance } = usePlayerFinances();
  const { width, height } = useWindowDimensions();
  const tutorialVisible = useTycoonTutorial((state) => state.visible);
  const openTutorial = useTycoonTutorial((state) => state.openTutorial);
  const closeTutorial = useTycoonTutorial((state) => state.closeTutorial);
  
  // Enhanced responsive breakpoints
  const isWeb = Platform.OS === 'web';
  const isSmallMobile = width < 400;
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;
  const isLargeDesktop = width >= 1440;

  const getDaysSinceLastVisit = () => {
    if (!lastVisit) return 0;
    const now = new Date();
    const lastVisitDate = new Date(lastVisit);
    const diffTime = Math.abs(now.getTime() - lastVisitDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const [sessionMinutes, setSessionMinutes] = useState(0);
  const [totalPlayMinutes, setTotalPlayMinutes] = useState(0);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(TUTORIAL_STORAGE_KEY)
      .then((completed) => {
        if (isMounted && completed !== 'true') openTutorial();
      })
      .catch((error) => {
        console.error('Could not load tutorial status:', error);
      });

    return () => {
      isMounted = false;
    };
  }, [openTutorial]);

  const finishTutorial = useCallback(async () => {
    try {
      await AsyncStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    } catch (error) {
      console.error('Could not save tutorial status:', error);
      Alert.alert(
        'Tutorial status not saved',
        'The tutorial may appear again next time.'
      );
    } finally {
      closeTutorial();
    }
  }, [closeTutorial]);

  useEffect(() => {
    const now = new Date();
    const lastVisitDate = lastVisit ? new Date(lastVisit) : now;
    const sessionDuration = Math.floor((now.getTime() - lastVisitDate.getTime()) / (1000 * 60));
    setSessionMinutes(sessionDuration);

    const loadTotal = async () => {
      const stored = await AsyncStorage.getItem('totalPlayMinutes');
      const total = stored ? parseInt(stored) : 0;
      const updated = total + sessionDuration;
      setTotalPlayMinutes(updated);
      await AsyncStorage.setItem('totalPlayMinutes', updated.toString());
    };
    loadTotal();
  }, []);

  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTicks(prev => prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const getFormattedTime = () => {
    const weeks = (ticks % 4) + 1;
    const months = Math.floor(ticks / 4) % 12 + 1;
    const years = Math.floor(ticks / 48) + 1;
    return `Y${years} M${months} W${weeks}`;
  };

  const formatMoney = (value: number) => {
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return `$${value.toFixed(2)}`;
  };

  // Responsive, range-based config for Tab Bar
  const getTabBarConfig = () => {
    const baseHeight = isMobile ? 64 : Math.min(80, Math.max(60, height * 0.1));
    return {
      height: baseHeight,
      iconSize: width >= 1024 ? 24 : 22,
      fontSize: width >= 1024 ? 14 : width >= 768 ? 13 : 12,
      padding: width >= 1024 ? 16 : width >= 768 ? 12 : 8,
      showLabels: width >= 768,
      orientation: 'horizontal',
      maxWidth: width > 1440 ? 1280 : width > 1024 ? 1100 : undefined,
    };
  };

  const config = getTabBarConfig();

  // Tab configuration with responsive labels
  const getTabTitle = (fullTitle: string, shortTitle: string) => {
    const translatedFullTitle = t(fullTitle);
    const translatedShortTitle = t(shortTitle);
    if (isDesktop) return translatedShortTitle;
    if (isSmallMobile) return translatedShortTitle;
    if (isMobile && translatedFullTitle.length > 8) return translatedShortTitle;
    return translatedFullTitle;
  };

  const tabScreenOptions = {
    tabBarActiveTintColor: Colors.primary[700],
    tabBarInactiveTintColor: Colors.neutral[500],
    tabBarShowLabel: config.showLabels,
    tabBarStyle: StyleSheet.flatten([
      styles.tabBar,
      {
        height: config.height,
        paddingHorizontal: width < 360 ? 0 : config.padding,
        paddingTop: config.padding / 2,
        paddingBottom: isWeb ? config.padding / 2 : Math.max(config.padding / 2, 6),
        // When a maxWidth is provided, use it and center the bar on large screens.
        width: config.maxWidth ? config.maxWidth : undefined,
        alignSelf: config.maxWidth ? ('center' as const) : ('stretch' as const),
        borderTopWidth: isDesktop ? 1 : isWeb ? 1 : 0,
        borderWidth: isDesktop ? 0 : 1,
        borderRadius: isDesktop ? 0 : 22,
        marginHorizontal: isDesktop || width < 360 ? 0 : 10,
        marginBottom: isDesktop ? 0 : 8,
        shadowOpacity: isWeb ? 0.12 : 0.08,
        elevation: isWeb ? 8 : 10,
      },
      isWeb ? styles.tabBarWeb : null,
      isDesktop ? styles.tabBarDesktop : null,
      isTablet ? styles.tabBarTablet : null,
    ]),
    tabBarLabelStyle: StyleSheet.flatten([
      styles.tabBarLabel,
      {
        fontSize: config.fontSize,
        marginTop: config.showLabels ? 2 : 0,
        display: config.showLabels ? 'flex' as const : 'none' as const,
      },
    ]),
    tabBarItemStyle: StyleSheet.flatten([
      styles.tabBarItem,
      {
        paddingVertical: config.padding / 2,
        paddingHorizontal: isDesktop ? 12 : config.padding / 2,
        minHeight: config.height - config.padding,
        // Always let items flex so they distribute evenly across the bar
        flex: 1,
        // remove forced minWidth on desktop so items can center properly
        minWidth: undefined,
      },
    ]),
    headerShown: false,
    tabBarHideOnKeyboard: true,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={['top', 'bottom']}>
      <View style={styles.statusRow} pointerEvents="none">
        <View style={[
          styles.playTimeOverlay,
          {
            paddingHorizontal: isDesktop ? 16 : isTablet ? 12 : 8,
            paddingVertical: isDesktop ? 8 : isTablet ? 6 : 4,
            borderRadius: isDesktop ? 16 : 12,
          }
        ]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[
              styles.playTimeText,
              {
                fontSize: isDesktop ? 16 : isTablet ? 14 : 12,
              }
            ]}
          >
            🌿 {getFormattedTime()} · {formatMoney(balance)}
          </Text>
        </View>
      </View>
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen
          name="index"
          options={{
            title: getTabTitle('Dashboard', 'Home'),
            tabBarAccessibilityLabel: getTabTitle('Dashboard', 'Home'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <House color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="market"
          options={{
            title: getTabTitle('Market', 'Market'),
            tabBarAccessibilityLabel: getTabTitle('Market', 'Market'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <Sprout color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="portfolio"
          options={{
            title: getTabTitle('Portfolio', 'Assets'),
            tabBarAccessibilityLabel: getTabTitle('Portfolio', 'Assets'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <WalletCards color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="LearnAndEarn"
          options={{
            title: getTabTitle('Learn & Earn', 'Learn'),
            tabBarAccessibilityLabel: getTabTitle('Learn & Earn', 'Learn'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <BookOpenText color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="events"
          options={{
            title: getTabTitle('Events', 'Events'),
            tabBarAccessibilityLabel: getTabTitle('Events', 'Events'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <CalendarHeart color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: getTabTitle('Profile', 'Profile'),
            tabBarAccessibilityLabel: getTabTitle('Profile', 'Profile'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <UserRound color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: getTabTitle('Settings', 'More'),
            tabBarAccessibilityLabel: getTabTitle('Settings', 'More'),
            tabBarIcon: ({ color, focused }) => (
              <View style={[
                styles.tabIconContainer,
                focused && styles.tabIconContainerActive,
                {
                  padding: isDesktop ? 8 : isTablet ? 6 : 4,
                  borderRadius: isDesktop ? 16 : 14,
                  minWidth: 40,
                  minHeight: 40,
                }
              ]}>
                <Settings2 color={color} size={config.iconSize} strokeWidth={2.2} />
              </View>
            ),
          }}
        />
      </Tabs>
      <TycoonTutorialOverlay
        visible={tutorialVisible}
        onDismiss={finishTutorial}
        bottomOffset={config.height + 12}
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    justifyContent: 'space-around',
    shadowColor: '#51412F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    position: 'relative',
    left: 0,
    right: 0,
    overflow: 'visible',
    paddingBottom: Platform.OS === 'ios' ? 8 : 4,
  },
  tabBarWeb: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    boxShadow: '0 -2px 8px rgba(57, 40, 26, 0.12)',
  },
  tabBarDesktop: {
    // Desktop uses full-width horizontal layout like mobile
    backgroundColor: Colors.card,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderColor: Colors.border,
    width: '100%',
    alignSelf: 'stretch',
    justifyContent: 'space-around',
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabBarTablet: {
    // Minor tweaks for tablet but keep standard bottom bar
    borderRadius: 22,
    marginHorizontal: 10,
    marginBottom: 8,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  tabBarLabel: {
    fontFamily: 'Nunito-Bold',
    textAlign: 'center',
    marginBottom: 0,
  },
  tabBarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 56,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    // "gap" is not supported in RN; use padding and explicit spacing where needed
    paddingHorizontal: 4,
  },
  tabIconContainerActive: {
    backgroundColor: Colors.accent[100],
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.accent[200],
  },
  playTimeOverlay: {
    backgroundColor: Colors.accent[300],
    borderWidth: 1,
    borderColor: Colors.accent[400],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    shadowColor: '#51412F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
    ...(Platform.OS === 'web' && {
      boxShadow: '0 4px 12px rgba(57, 40, 26, 0.16)',
    }),
  },
  statusRow: {
    width: '100%',
    maxWidth: 1280,
    minHeight: 44,
    alignSelf: 'center',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  playTimeText: {
    fontFamily: 'Nunito-Bold',
    color: Colors.text,
    textAlign: 'center',
    flexShrink: 1,
  },
});