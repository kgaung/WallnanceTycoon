import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArrowLeft, Check, Palette, ShoppingBag, Sparkles } from 'lucide-react-native';
import Text from '@/src/components/LocalizedText';
import { useErrorSoundEffect } from '@/src/components/AudioProvider';
import SeasonalShopAvatar from '@/src/components/profile/SeasonalShopAvatar';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useSettings } from '@/src/hooks/settings/useSettings';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import { useTranslation } from '@/src/hooks/settings/translations';
import { setActivePlayerAvatar } from '@/utils/playerProfiles';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import {
  PROFILE_AVATAR_KEY,
  PROFILE_BORDER_STORAGE_KEY,
  SHOP_COSMETICS,
  SHOP_OWNED_STORAGE_KEY,
  type ShopCosmetic,
} from '@/src/constants/cosmeticShop';

export default function ShopScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 500;
  const { wlcBalance, isLoading: financesLoading, purchaseCosmetic } = usePlayerFinances();
  const { settings, updateSetting, isLoading: settingsLoading } = useSettings();
  const t = useTranslation();
  const playErrorSoundEffect = useErrorSoundEffect();
  const [ownedCosmetics, setOwnedCosmetics] = useState<string[]>([]);
  const [equippedAvatarId, setEquippedAvatarId] = useState('mina');
  const [equippedBorderId, setEquippedBorderId] = useState('none');
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [confirmItem, setConfirmItem] = useState<ShopCosmetic | null>(null);
  const [isBuying, setIsBuying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(SHOP_OWNED_STORAGE_KEY),
      AsyncStorage.getItem(PROFILE_AVATAR_KEY),
      AsyncStorage.getItem(PROFILE_BORDER_STORAGE_KEY),
    ])
      .then(([serialized, avatarId, borderId]) => {
        if (serialized) {
          const parsed: unknown = JSON.parse(serialized);
          if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string') && active) {
            setOwnedCosmetics(parsed);
          }
        }
        if (active && avatarId) setEquippedAvatarId(avatarId);
        if (active && borderId) setEquippedBorderId(borderId);
      })
      .catch((error) => {
        console.error('Could not load cosmetic shop inventory:', error);
        if (active) setFeedback('Your shop inventory could not be loaded. Please try again.');
      })
      .finally(() => {
        if (active) setInventoryLoading(false);
      });
    return () => { active = false; };
  }, []);

  const equipItem = async (item: ShopCosmetic) => {
    if (item.avatarId) {
      await AsyncStorage.setItem(PROFILE_AVATAR_KEY, item.avatarId);
      await setActivePlayerAvatar(item.avatarId);
      setEquippedAvatarId(item.avatarId);
    }
    if (item.borderId) {
      await AsyncStorage.setItem(PROFILE_BORDER_STORAGE_KEY, item.borderId);
      setEquippedBorderId(item.borderId);
    }
    if (item.themeId) await updateSetting('gameTheme', item.themeId);
    setFeedback(`${item.name} equipped.`);
  };

  const confirmPurchase = async () => {
    const item = confirmItem;
    if (!item || isBuying || ownedCosmetics.includes(item.id)) return;
    setIsBuying(true);
    setFeedback(null);

    try {
      const nextOwned = await purchaseCosmetic(item.id, item.priceWlc);
      setOwnedCosmetics(nextOwned);
      setConfirmItem(null);
      try {
        await equipItem(item);
      } catch (equipError) {
        console.error('Cosmetic purchased but could not be equipped:', equipError);
        setFeedback(`${item.name} purchased. Equip it from your Profile or Settings.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Purchase could not be completed. Please try again.';
      if (message.toLowerCase().includes('not enough')) playErrorSoundEffect();
      setFeedback(message);
    } finally {
      setIsBuying(false);
    }
  };

  const isEquipped = (item: ShopCosmetic): boolean => {
    if (item.avatarId) return item.avatarId === equippedAvatarId;
    if (item.borderId) return item.borderId === equippedBorderId;
    return item.themeId === settings.gameTheme;
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={() => router.replace('/profile')} style={styles.backButton}>
            <ArrowLeft size={19} color={Colors.primary[700]} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Mochi's Corner</Text>
            <Text style={[styles.title, isSmallScreen && styles.titleSmall]}>Cozy Shop</Text>
            <Text style={styles.subtitle}>Small treats to make your tycoon world feel like yours.</Text>
          </View>
          <View style={styles.walletPill}>
            <Text style={styles.walletEmoji}>🪙</Text>
            <Text style={styles.walletValue}>{financesLoading ? '…' : wlcBalance.toLocaleString()} WLC</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Sparkles size={18} color={Colors.accent[700]} />
          <Text style={styles.infoText}>Spend earned in-game WLC on permanent cosmetics. No real-money purchases or random boxes.</Text>
        </View>

        <View style={styles.sectionHeading}>
          <ShoppingBag size={18} color={Colors.primary[700]} />
          <Text style={styles.sectionTitle}>Seasonal collection</Text>
        </View>

        <View style={[styles.itemGrid, isSmallScreen && styles.itemGridSmall]}>
          {SHOP_COSMETICS.map((item) => {
            const owned = ownedCosmetics.includes(item.id);
            const equipped = isEquipped(item);
            return (
              <View key={item.id} style={[styles.itemCard, isSmallScreen && styles.itemCardSmall]}>
                <View style={[styles.itemPreview, item.category === 'theme' && item.themeId === 'pine' && styles.pinePreview, item.category === 'theme' && item.themeId === 'berry' && styles.berryPreview]}>
                  {item.avatarId ? (
                    <SeasonalShopAvatar avatarId={item.avatarId} size={76} />
                  ) : item.borderId ? (
                    <View style={styles.borderPreview}>
                      <SeasonalShopAvatar avatarId="seasonal_snow_mochi" size={56} />
                    </View>
                  ) : (
                    <View style={styles.themePreviewCard}>
                      <View style={[styles.themePreviewBar, item.themeId === 'pine' ? styles.pinePrimary : styles.berryPrimary]} />
                      <View style={[styles.themePreviewLine, item.themeId === 'pine' ? styles.pineSecondary : styles.berrySecondary]} />
                      <View style={[styles.themePreviewLineShort, item.themeId === 'pine' ? styles.pineAccent : styles.berryAccent]} />
                    </View>
                  )}
                </View>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemDescription}>{item.description}</Text>
                {owned ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={equipped || inventoryLoading || (settingsLoading && Boolean(item.themeId))}
                    onPress={() => void equipItem(item).catch(() => setFeedback('Could not equip this item. Please try again.'))}
                    style={[styles.actionButton, equipped && styles.ownedButton]}
                  >
                    <Text style={[styles.actionButtonText, equipped && styles.ownedButtonText]}>
                      {equipped ? t('Equipped') : t('Equip')}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    disabled={inventoryLoading || financesLoading || settingsLoading || isBuying}
                    onPress={() => {
                      setFeedback(null);
                      if (wlcBalance < item.priceWlc) {
                        setFeedback(`Not enough WLC for ${item.name}. You need ${item.priceWlc - wlcBalance} more.`);
                        playErrorSoundEffect();
                        return;
                      }
                      setConfirmItem(item);
                    }}
                    style={styles.actionButton}
                  >
                    <Text style={styles.actionButtonText}>🪙 {item.priceWlc} WLC · <Text>Get</Text></Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

        <Text style={styles.footerHint}>New looks are cosmetic only and don’t change your market results.</Text>
      </ScrollView>

      <Modal visible={Boolean(confirmItem)} transparent animationType="fade" onRequestClose={() => !isBuying && setConfirmItem(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Confirm cosmetic purchase</Text>
            <Text style={styles.confirmText}>{confirmItem?.name}</Text>
            <Text style={styles.confirmText}>
              <Text>Spend</Text> {confirmItem?.priceWlc ?? 0} WLC <Text>from your in-game wallet? The item stays in your collection.</Text>
            </Text>
            <View style={styles.confirmActions}>
              <Pressable accessibilityRole="button" disabled={isBuying} onPress={() => setConfirmItem(null)} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={isBuying} onPress={() => void confirmPurchase()} style={styles.confirmButton}>
                <Text style={styles.confirmButtonText}>{isBuying ? t('Getting…') : t('Confirm')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { width: '100%', maxWidth: 1080, alignSelf: 'center', padding: Layout.spacing.lg, paddingBottom: Layout.spacing.xxl },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.md, marginTop: Layout.spacing.md, marginBottom: Layout.spacing.lg },
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: Layout.borderRadius.md, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  headerCopy: { flex: 1 },
  eyebrow: { color: Colors.secondary[700], fontFamily: 'Nunito-Bold', fontSize: 10, letterSpacing: 1.1 },
  title: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 28 },
  titleSmall: { fontSize: 23 },
  subtitle: { color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 12 },
  walletPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.accent[50], borderRadius: Layout.borderRadius.pill, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: Colors.accent[200] },
  walletEmoji: { fontSize: 14 },
  walletValue: { color: Colors.accent[800], fontFamily: 'Nunito-Bold', fontSize: 12 },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm, padding: Layout.spacing.md, backgroundColor: Colors.card, borderRadius: Layout.borderRadius.md, borderWidth: 1, borderColor: Colors.border, marginBottom: Layout.spacing.lg },
  infoText: { flex: 1, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 12, lineHeight: 18 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: Layout.spacing.sm, marginBottom: Layout.spacing.md },
  sectionTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 17 },
  itemGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Layout.spacing.md },
  itemGridSmall: { gap: Layout.spacing.sm },
  itemCard: { width: '31.5%', minWidth: 220, flexGrow: 1, padding: Layout.spacing.md, borderRadius: Layout.borderRadius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card },
  itemCardSmall: { width: '100%', minWidth: 0 },
  itemPreview: { height: 132, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background, borderRadius: Layout.borderRadius.md, marginBottom: Layout.spacing.sm },
  pinePreview: { backgroundColor: '#EAF0E5' },
  berryPreview: { backgroundColor: '#F1E8E8' },
  borderPreview: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: '#A8C19F', backgroundColor: Colors.card },
  themePreviewCard: { width: 94, height: 74, borderRadius: 13, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, padding: 10, gap: 7 },
  themePreviewBar: { height: 14, borderRadius: 7, backgroundColor: Colors.primary[500] },
  themePreviewLine: { width: '86%', height: 8, borderRadius: 4, backgroundColor: Colors.secondary[300] },
  themePreviewLineShort: { width: '60%', height: 8, borderRadius: 4, backgroundColor: Colors.accent[300] },
  pinePrimary: { backgroundColor: '#587650' },
  pineSecondary: { backgroundColor: '#A8C19F' },
  pineAccent: { backgroundColor: '#C89738' },
  berryPrimary: { backgroundColor: '#AF687F' },
  berrySecondary: { backgroundColor: '#C6D9C0' },
  berryAccent: { backgroundColor: '#EFC96B' },
  itemName: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 15 },
  itemDescription: { minHeight: 38, marginTop: 3, marginBottom: Layout.spacing.sm, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 11, lineHeight: 16 },
  actionButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.primary[600] },
  actionButtonText: { color: '#FFFFFF', fontFamily: 'Nunito-Bold', fontSize: 12 },
  ownedButton: { backgroundColor: Colors.secondary[100], borderWidth: 1, borderColor: Colors.secondary[300] },
  ownedButtonText: { color: Colors.secondary[800] },
  feedback: { marginTop: Layout.spacing.md, color: Colors.primary[700], fontFamily: 'Nunito-SemiBold', fontSize: 12 },
  footerHint: { marginTop: Layout.spacing.lg, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 11, textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Layout.spacing.lg, backgroundColor: 'rgba(30, 26, 22, 0.55)' },
  confirmCard: { width: '100%', maxWidth: 420, padding: Layout.spacing.lg, borderRadius: Layout.borderRadius.lg, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  confirmTitle: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 19 },
  confirmText: { marginTop: Layout.spacing.sm, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 13, lineHeight: 19 },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Layout.spacing.sm, marginTop: Layout.spacing.lg },
  cancelButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: Layout.spacing.md, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.background },
  cancelButtonText: { color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 12 },
  confirmButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: Layout.spacing.lg, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.primary[600] },
  confirmButtonText: { color: '#FFFFFF', fontFamily: 'Nunito-Bold', fontSize: 12 },
});
