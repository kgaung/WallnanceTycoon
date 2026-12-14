import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions, Modal, TextInput } from 'react-native';
import Text from '@/src/components/LocalizedText';
import { Animated } from 'react-native';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import GameButton from '@/src/components/buttons/GameButton';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useMarketPrices } from '@/src/hooks/market/useMarketPrices';
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { useCompanyShares } from '@/src/hooks/useCompanyShares';
import PortfolioInsights from '@/src/components/charts/PortfolioInsights';

export default function PortfolioScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const { balance, portfolio, playerStats, sellCoin } = usePlayerFinances();
  const prices = useMarketPrices();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;
  const isTablet = width >= 768;

  const shares = useCompanyShares();
  const enrichedPortfolio = Object.entries(portfolio).map(([name, entry]) => {
    const marketItem = [...prices, ...shares].find(p => p.name === name);
    const currentPrice = marketItem?.price ?? entry.avgPrice;
    const totalCost = entry.avgPrice * entry.quantity;
    const totalValue = currentPrice * entry.quantity;
    const gainLoss = totalValue - totalCost;
    const roi = totalCost === 0 ? 0 : (gainLoss / totalCost) * 100;

    return {
      id: name,
      name,
      emoji: marketItem?.emoji || '❓',
      quantity: entry.quantity,
      avgPrice: entry.avgPrice,
      currentPrice,
      totalValue,
      totalCost,
      gainLoss,
      roi,
    };
  });

  const [sortBy, setSortBy] = useState<'Name' | 'Gain/Loss' | 'Value'>('Name');
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [sellingAssetName, setSellingAssetName] = useState<string | null>(null);
  const [sellQuantity, setSellQuantity] = useState('');
  const [sellError, setSellError] = useState<string | null>(null);
  const [isSelling, setIsSelling] = useState(false);
  const assetToSell = enrichedPortfolio.find(asset => asset.name === sellingAssetName);

  const badgeAnim = useState(new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(badgeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const totalPortfolioValue = enrichedPortfolio.reduce((acc, cur) => acc + cur.totalValue, 0);
  const totalPortfolioCost = enrichedPortfolio.reduce((acc, cur) => acc + cur.totalCost, 0);
  const totalPortfolioChange = totalPortfolioCost > 0
    ? ((totalPortfolioValue - totalPortfolioCost) / totalPortfolioCost) * 100
    : 0;

  const portfolioAssets = enrichedPortfolio.map(asset => ({
    name: asset.name,
    value: asset.totalValue,
    cost: asset.totalCost,
    quantity: asset.quantity,
    change: asset.roi,
    gainLoss: asset.gainLoss,
    emoji: asset.emoji,
  }));

  const openSellModal = (assetName: string) => {
    const asset = enrichedPortfolio.find(item => item.name === assetName);
    if (!asset) return;

    setSellingAssetName(assetName);
    setSellQuantity(String(asset.quantity));
    setSellError(null);
  };

  const handleSellAsset = async () => {
    if (!assetToSell) return;

    const quantity = Number(sellQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setSellError('Enter a quantity greater than zero.');
      return;
    }
    if (sellQuantity.includes('.') && sellQuantity.split('.')[1].length > 8) {
      setSellError('Quantity can have up to 8 decimal places.');
      return;
    }
    if (quantity > assetToSell.quantity) {
      setSellError(`You only have ${assetToSell.quantity} ${assetToSell.name}.`);
      return;
    }

    setIsSelling(true);
    setSellError(null);
    try {
      await sellCoin(assetToSell.name, quantity, assetToSell.currentPrice);
      setSellingAssetName(null);
    } catch (error) {
      setSellError(error instanceof Error ? error.message : 'Unable to sell this asset.');
    } finally {
      setIsSelling(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <View style={[
          styles.header, 
          isSmallScreen && styles.headerSmall,
          isTablet && styles.headerTablet
        ]}>
          <Text style={[
            styles.title, 
            isSmallScreen && styles.titleSmall,
            isTablet && styles.titleTablet
          ]}>
            Portfolio
          </Text>
          <Text style={[
            styles.subtitle, 
            isSmallScreen && styles.subtitleSmall,
            isTablet && styles.subtitleTablet
          ]}>
            Your Current Assets
          </Text>
          <Text style={[
            styles.balance, 
            isSmallScreen && styles.balanceSmall,
            isTablet && styles.balanceTablet
          ]}>
            💰 Balance: ${balance.toLocaleString()}
          </Text>
        </View>

        <View style={[styles.portfolioValueSection, isSmallScreen && styles.portfolioValueSectionSmall]}>
          <Text style={styles.portfolioValueLabel}>TOTAL ASSET VALUE</Text>
          <Text style={[styles.portfolioValueAmount, isSmallScreen && styles.portfolioValueAmountSmall]}>
            ${totalPortfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <View style={styles.portfolioHeroFooter}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Invested</Text>
              <Text style={styles.heroMetricValue}>${totalPortfolioCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Text>
            </View>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Unrealized P&L</Text>
              <Text style={[
                styles.heroMetricValue,
                { color: totalPortfolioValue >= totalPortfolioCost ? Colors.success[600] : Colors.error[600] },
              ]}>
                {totalPortfolioValue >= totalPortfolioCost ? '+' : ''}${(totalPortfolioValue - totalPortfolioCost).toLocaleString(undefined, { maximumFractionDigits: 2 })} ({totalPortfolioChange.toFixed(2)}%)
              </Text>
            </View>
          </View>
        </View>

        {/* Holdings-based distribution, performance, and real trade history */}
        {(enrichedPortfolio.length > 0 || playerStats.transactions.length > 0) && (
          <PortfolioInsights
            assets={portfolioAssets}
            transactions={playerStats.transactions}
            totalValue={totalPortfolioValue}
            totalCost={totalPortfolioCost}
            totalChange={totalPortfolioChange}
          />
        )}

        {/* Individual asset analysis is based on actual holdings and completed trades. */}
        {selectedAsset && enrichedPortfolio.find(asset => asset.name === selectedAsset) && (
          (() => {
            const asset = enrichedPortfolio.find(item => item.name === selectedAsset)!;
            const assetTransactions = playerStats.transactions
              .filter(transaction => transaction.coinName === asset.name)
              .slice(0, 4);
            return (
              <View style={styles.analysisCard}>
                <Text style={styles.analysisTitle}>{asset.emoji} {asset.name} performance</Text>
                <View style={styles.analysisMetrics}>
                  <View style={styles.analysisMetric}>
                    <Text style={styles.analysisLabel}>Current value</Text>
                    <Text style={styles.analysisValue}>${asset.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Text>
                  </View>
                  <View style={styles.analysisMetric}>
                    <Text style={styles.analysisLabel}>Average buy</Text>
                    <Text style={styles.analysisValue}>${asset.avgPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Text>
                  </View>
                  <View style={styles.analysisMetric}>
                    <Text style={styles.analysisLabel}>Unrealized return</Text>
                    <Text style={[
                      styles.analysisValue,
                      { color: asset.gainLoss >= 0 ? Colors.success[600] : Colors.error[600] },
                    ]}>
                      {asset.gainLoss >= 0 ? '+' : ''}${asset.gainLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({asset.roi.toFixed(2)}%)
                    </Text>
                  </View>
                </View>
                {assetTransactions.length > 0 && (
                  <View style={styles.assetHistory}>
                    <Text style={styles.analysisLabel}>Recent trades</Text>
                    {assetTransactions.map(transaction => (
                      <View key={transaction.id} style={styles.assetHistoryRow}>
                        <Text style={styles.assetHistoryText}>
                          {transaction.type === 'buy' ? 'Bought' : 'Sold'} {transaction.quantity.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                        </Text>
                        <Text style={styles.assetHistoryText}>
                          ${transaction.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} · {new Date(transaction.timestamp).toLocaleDateString()}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })()
        )}

        <View style={styles.portfolioSection}>
          <View style={styles.sectionHeader}>
            <Text style={[
              styles.portfolioTitle, 
              isSmallScreen && styles.portfolioTitleSmall,
              isTablet && styles.portfolioTitleTablet
            ]}>
              Current Holdings
            </Text>
          </View>

          <View style={[
            styles.sortSection, 
            isSmallScreen && styles.sortSectionSmall,
            isTablet && styles.sortSectionTablet
          ]}>
            <Text style={[
              styles.sortLabel, 
              isSmallScreen && styles.sortLabelSmall,
              isTablet && styles.sortLabelTablet
            ]}>
              Sort By:
            </Text>
            <View style={[
              styles.sortButtons, 
              isSmallScreen && styles.sortButtonsSmall,
              isTablet && styles.sortButtonsTablet
            ]}>
              {['Name', 'Gain/Loss', 'Value'].map((option) => (
                <TouchableOpacity
                  key={option}
                  onPress={() => setSortBy(option as 'Name' | 'Gain/Loss' | 'Value')}
                  style={[
                    styles.sortButton,
                    sortBy === option && styles.sortButtonActive,
                    isSmallScreen && styles.sortButtonSmall,
                    isTablet && styles.sortButtonTablet
                  ]}
                >
                  <Text style={[
                    styles.sortButtonText,
                    sortBy === option && styles.sortButtonTextActive,
                    isSmallScreen && styles.sortButtonTextSmall,
                    isTablet && styles.sortButtonTextTablet
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {[...enrichedPortfolio]
            .sort((a, b) => {
              switch (sortBy) {
                case 'Name': return a.name.localeCompare(b.name);
                case 'Gain/Loss': return b.gainLoss - a.gainLoss;
                case 'Value': return b.totalValue - a.totalValue;
              }
            })
            .map((coin) => (
            <View key={coin.id} style={[
              styles.assetCard, 
              isSmallScreen && styles.assetCardSmall,
              isTablet && styles.assetCardTablet
            ]}>
              <TouchableOpacity
                style={styles.assetHeader}
                onPress={() => setSelectedAsset(selectedAsset === coin.name ? null : coin.name)}
              >
                <View style={styles.assetHeaderContent}>
                  <Text style={[
                    styles.assetName, 
                    isSmallScreen && styles.assetNameSmall,
                    isTablet && styles.assetNameTablet
                  ]}>
                    {coin.emoji} {coin.name}
                  </Text>
                  <View style={styles.assetHeaderRight}>
                    <Animated.Text style={[
                      styles.assetBadge,
                      {
                        backgroundColor: coin.gainLoss >= 0 ? 'rgba(0, 200, 83, 0.1)' : 'rgba(229, 57, 53, 0.1)',
                        color: coin.gainLoss >= 0 ? 'green' : 'red',
                        opacity: badgeAnim,
                        transform: [{ translateY: badgeAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
                      },
                      isSmallScreen && styles.assetBadgeSmall,
                      isTablet && styles.assetBadgeTablet
                    ]}>
                      {coin.gainLoss >= 0 ? '+' : ''}
                      {coin.roi.toFixed(2)}%
                    </Animated.Text>
                    <Text style={[
                      styles.expandIcon, 
                      isSmallScreen && styles.expandIconSmall,
                      isTablet && styles.expandIconTablet
                    ]}>
                      {selectedAsset === coin.name ? '📊' : '📈'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
              
              <View style={[
                styles.assetDetails, 
                isSmallScreen && styles.assetDetailsSmall,
                isTablet && styles.assetDetailsTablet
              ]}>
                <Text style={[
                  styles.holdingText, 
                  isSmallScreen && styles.holdingTextSmall,
                  isTablet && styles.holdingTextTablet
                ]}>
                  Holdings: {coin.quantity}
                </Text>
                <Text style={[
                  styles.priceText, 
                  isSmallScreen && styles.priceTextSmall,
                  isTablet && styles.priceTextTablet
                ]}>
                  Avg Buy Price: ${coin.avgPrice.toFixed(2)}
                </Text>
                <Text style={[
                  styles.priceText, 
                  isSmallScreen && styles.priceTextSmall,
                  isTablet && styles.priceTextTablet
                ]}>
                  Current Price: ${coin.currentPrice.toFixed(2)}
                </Text>
                <Text style={[
                  styles.priceText,
                  { color: coin.gainLoss >= 0 ? 'green' : 'red' },
                  isSmallScreen && styles.priceTextSmall,
                  isTablet && styles.priceTextTablet
                ]}>
                  {coin.gainLoss >= 0 ? 'Profit' : 'Loss'}: ${coin.gainLoss.toFixed(2)}
                </Text>
                
                <View style={[
                  styles.metricsRow, 
                  isSmallScreen && styles.metricsRowSmall,
                  isTablet && styles.metricsRowTablet
                ]}>
                  <Text style={[
                    styles.metricText, 
                    isSmallScreen && styles.metricTextSmall,
                    isTablet && styles.metricTextTablet
                  ]}>
                    Total Cost: ${coin.avgPrice * coin.quantity === 0 ? '0.00' : (coin.avgPrice * coin.quantity).toFixed(2)}
                  </Text>
                  <Text style={[
                    styles.metricText, 
                    isSmallScreen && styles.metricTextSmall,
                    isTablet && styles.metricTextTablet
                  ]}>
                    Current Value: ${coin.totalValue.toFixed(2)}
                  </Text>
                </View>
              </View>
              
              <View style={[
                styles.buttonContainer, 
                isSmallScreen && styles.buttonContainerSmall,
                isTablet && styles.buttonContainerTablet
              ]}>
                <GameButton
                  title="📈 Buy More"
                  onPress={() => {
                    (navigation as any).navigate('market', {
                      action: 'buy',
                      coin: coin.name,
                    });
                  }}
                  style={[
                    styles.buyButton, 
                    isSmallScreen && styles.actionButtonSmall,
                    isTablet && styles.actionButtonTablet
                  ]}
                  textStyle={[
                    styles.buttonText, 
                    isSmallScreen && styles.buttonTextSmall,
                    isTablet && styles.buttonTextTablet
                  ]}
                />
                <GameButton
                  title="📉 Sell Asset"
                  onPress={() => openSellModal(coin.name)}
                  style={[
                    styles.sellButton, 
                    isSmallScreen && styles.actionButtonSmall,
                    isTablet && styles.actionButtonTablet
                  ]}
                  textStyle={[
                    styles.buttonText, 
                    isSmallScreen && styles.buttonTextSmall,
                    isTablet && styles.buttonTextTablet
                  ]}
                />
                <TouchableOpacity
                  style={[
                    styles.analyzeButton, 
                    isSmallScreen && styles.analyzeButtonSmall,
                    isTablet && styles.analyzeButtonTablet
                  ]}
                  onPress={() => setSelectedAsset(selectedAsset === coin.name ? null : coin.name)}
                >
                  <Text style={[
                    styles.analyzeButtonText, 
                    isSmallScreen && styles.analyzeButtonTextSmall,
                    isTablet && styles.analyzeButtonTextTablet
                  ]}>
                    📊 Analyze
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          
          {enrichedPortfolio.length === 0 && (
            <View style={[
              styles.emptyPortfolio, 
              isSmallScreen && styles.emptyPortfolioSmall,
              isTablet && styles.emptyPortfolioTablet
            ]}>
              <Text style={[
                styles.emptyPortfolioText, 
                isSmallScreen && styles.emptyPortfolioTextSmall,
                isTablet && styles.emptyPortfolioTextTablet
              ]}>
                No assets yet
              </Text>
              <Text style={[
                styles.emptyPortfolioSubtext, 
                isSmallScreen && styles.emptyPortfolioSubtextSmall,
                isTablet && styles.emptyPortfolioSubtextTablet
              ]}>
                Buy some coins to start building your portfolio!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(assetToSell)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSelling) setSellingAssetName(null);
        }}
      >
        <View style={styles.sellModalOverlay}>
          <View style={styles.sellModal}>
            {assetToSell && (
              <>
                <Text style={styles.sellModalTitle}>
                  Sell {assetToSell.emoji} {assetToSell.name}
                </Text>
                <Text style={styles.sellModalSubtitle}>
                  You own {assetToSell.quantity.toLocaleString(undefined, { maximumFractionDigits: 8 })} · ${assetToSell.currentPrice.toFixed(2)} each
                </Text>

                <View style={styles.sellQuantityHeader}>
                  <Text style={styles.sellQuantityLabel}>Quantity to sell</Text>
                  <TouchableOpacity
                    onPress={() => setSellQuantity(String(assetToSell.quantity))}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.sellAllText}>Sell all</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  accessibilityLabel="Quantity to sell"
                  style={styles.sellQuantityInput}
                  value={sellQuantity}
                  onChangeText={setSellQuantity}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                />
                <Text style={styles.sellEstimate}>
                  Estimated gross proceeds: ${(assetToSell.currentPrice * (Number(sellQuantity) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
                {sellError && <Text style={styles.sellError}>{sellError}</Text>}

                <View style={styles.sellModalActions}>
                  <TouchableOpacity
                    style={styles.sellCancelButton}
                    onPress={() => setSellingAssetName(null)}
                    disabled={isSelling}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.sellCancelText}>Keep asset</Text>
                  </TouchableOpacity>
                  <GameButton
                    title={isSelling ? 'Selling…' : 'Confirm sale'}
                    onPress={handleSellAsset}
                    disabled={isSelling}
                    style={styles.sellConfirmButton}
                    textStyle={styles.sellConfirmText}
                  />
                </View>
              </>
            )}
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
  headerTablet: {
    marginBottom: Layout.spacing.xxl,
    marginTop: Layout.spacing.xxl,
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
  titleTablet: {
    fontSize: 40,
  },
  subtitle: {
    fontFamily: 'Nunito-Regular',
    fontSize: 18,
    color: Colors.neutral[600],
  },
  subtitleSmall: {
    fontSize: 14,
  },
  subtitleTablet: {
    fontSize: 22,
  },
  balance: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.primary[600],
    marginTop: Layout.spacing.md,
  },
  balanceSmall: {
    fontSize: 16,
    marginTop: Layout.spacing.sm,
  },
  balanceTablet: {
    fontSize: 24,
    marginTop: Layout.spacing.lg,
  },
  portfolioValueSection: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  portfolioValueSectionSmall: {
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.md,
  },
  portfolioValueSectionTablet: {
    marginBottom: Layout.spacing.xl,
  },
  portfolioValueLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 11,
    letterSpacing: 1,
    color: Colors.neutral[500],
    marginBottom: 6,
  },
  portfolioValueLabelSmall: {
    fontSize: 14,
  },
  portfolioValueLabelTablet: {
    fontSize: 20,
  },
  portfolioValueAmount: {
    fontFamily: 'Nunito-Bold',
    fontSize: 32,
    color: Colors.text,
  },
  portfolioValueAmountSmall: {
    fontSize: 25,
  },
  portfolioValueAmountTablet: {
    fontSize: 32,
  },
  portfolioHeroFooter: {
    flexDirection: 'row',
    gap: Layout.spacing.lg,
    marginTop: Layout.spacing.md,
    paddingTop: Layout.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  heroMetric: {
    flex: 1,
  },
  heroMetricLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
    marginBottom: 4,
  },
  heroMetricValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.text,
  },
  plSnapshotSection: {
    marginTop: Layout.spacing.sm,
    marginBottom: Layout.spacing.lg,
  },
  plSnapshotSectionSmall: {
    marginTop: Layout.spacing.xs,
    marginBottom: Layout.spacing.md,
  },
  plSnapshotSectionTablet: {
    marginTop: Layout.spacing.md,
    marginBottom: Layout.spacing.xl,
  },
  plSnapshotLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.neutral[800],
    marginBottom: 4,
  },
  plSnapshotLabelSmall: {
    fontSize: 14,
  },
  plSnapshotLabelTablet: {
    fontSize: 20,
  },
  plSnapshotRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  plSnapshotRowSmall: {
    flexDirection: 'column',
    gap: 4,
  },
  plSnapshotRowTablet: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  plSnapshotItem: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[600],
  },
  plSnapshotItemSmall: {
    fontSize: 12,
  },
  plSnapshotItemTablet: {
    fontSize: 18,
  },
  portfolioSection: {
    marginBottom: Layout.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  portfolioTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.primary[600],
  },
  portfolioTitleSmall: {
    fontSize: 18,
  },
  portfolioTitleTablet: {
    fontSize: 26,
  },
  sortSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.md,
  },
  sortSectionSmall: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: Layout.spacing.sm,
  },
  sortSectionTablet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.lg,
  },
  sortLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.neutral[700],
  },
  sortLabelSmall: {
    fontSize: 14,
  },
  sortLabelTablet: {
    fontSize: 20,
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButtonsSmall: {
    gap: 6,
  },
  sortButtonsTablet: {
    gap: 12,
  },
  sortButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.neutral[200],
    borderRadius: 6,
  },
  sortButtonSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  sortButtonTablet: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sortButtonActive: {
    backgroundColor: Colors.primary[500],
  },
  sortButtonText: {
    fontSize: 13,
    fontFamily: 'Nunito-Regular',
    color: Colors.neutral[700],
  },
  sortButtonTextSmall: {
    fontSize: 11,
  },
  sortButtonTextTablet: {
    fontSize: 16,
  },
  sortButtonTextActive: {
    color: '#fff',
  },
  assetCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: Layout.spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Layout.shadows.small,
  },
  assetCardSmall: {
    borderRadius: 12,
    padding: 12,
    marginBottom: Layout.spacing.sm,
  },
  assetCardTablet: {
    borderRadius: 20,
    padding: 24,
    marginBottom: Layout.spacing.lg,
  },
  assetHeader: {
    marginBottom: Layout.spacing.md,
  },
  assetHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assetHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  assetName: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.neutral[800],
  },
  assetNameSmall: {
    fontSize: 14,
  },
  assetNameTablet: {
    fontSize: 20,
  },
  assetBadge: {
    fontSize: 12,
    fontFamily: 'Nunito-Bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  assetBadgeSmall: {
    fontSize: 10,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  assetBadgeTablet: {
    fontSize: 14,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  expandIcon: {
    fontSize: 16,
  },
  expandIconSmall: {
    fontSize: 14,
  },
  expandIconTablet: {
    fontSize: 20,
  },
  assetDetails: {
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  assetDetailsSmall: {
    gap: Layout.spacing.xs,
    marginBottom: Layout.spacing.sm,
  },
  assetDetailsTablet: {
    gap: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
  },
  holdingText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    color: Colors.neutral[700],
  },
  holdingTextSmall: {
    fontSize: 12,
  },
  holdingTextTablet: {
    fontSize: 18,
  },
  priceText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    color: Colors.primary[600],
  },
  priceTextSmall: {
    fontSize: 12,
  },
  priceTextTablet: {
    fontSize: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  metricsRowSmall: {
    flexDirection: 'column',
    gap: 4,
    marginTop: 4,
  },
  metricsRowTablet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  metricText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 13,
    color: Colors.neutral[600],
  },
  metricTextSmall: {
    fontSize: 11,
  },
  metricTextTablet: {
    fontSize: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: Layout.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral[200],
    paddingTop: Layout.spacing.md,
    marginTop: Layout.spacing.md,
  },
  buttonContainerSmall: {
    gap: Layout.spacing.sm,
    paddingTop: Layout.spacing.sm,
    marginTop: Layout.spacing.sm,
  },
  buttonContainerTablet: {
    gap: Layout.spacing.lg,
    paddingTop: Layout.spacing.lg,
    marginTop: Layout.spacing.lg,
  },
  buyButton: {
    backgroundColor: Colors.success[500],
    flex: 1,
    borderRadius: 50,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  sellButton: {
    backgroundColor: Colors.error[500],
    flex: 1,
    borderRadius: 50,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  sellModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(32, 26, 20, 0.55)',
    padding: Layout.spacing.lg,
  },
  sellModal: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    ...Layout.shadows.large,
  },
  sellModalTitle: {
    fontFamily: 'Nunito-Bold',
    color: Colors.text,
    fontSize: 22,
    marginBottom: Layout.spacing.xs,
  },
  sellModalSubtitle: {
    fontFamily: 'Nunito-Regular',
    color: Colors.textSecondary,
    fontSize: 13,
    marginBottom: Layout.spacing.lg,
  },
  sellQuantityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Layout.spacing.xs,
  },
  sellQuantityLabel: {
    fontFamily: 'Nunito-SemiBold',
    color: Colors.text,
    fontSize: 14,
  },
  sellAllText: {
    fontFamily: 'Nunito-Bold',
    color: Colors.primary[600],
    fontSize: 13,
  },
  sellQuantityInput: {
    minHeight: 52,
    backgroundColor: Colors.background,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.md,
    paddingHorizontal: Layout.spacing.md,
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
  },
  sellEstimate: {
    fontFamily: 'Nunito-SemiBold',
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Layout.spacing.sm,
  },
  sellError: {
    fontFamily: 'Nunito-SemiBold',
    color: Colors.error[700],
    fontSize: 13,
    marginTop: Layout.spacing.sm,
  },
  sellModalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.lg,
  },
  sellCancelButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral[100],
    borderRadius: Layout.borderRadius.md,
  },
  sellCancelText: {
    fontFamily: 'Nunito-Bold',
    color: Colors.neutral[700],
    fontSize: 14,
  },
  sellConfirmButton: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    backgroundColor: Colors.error[600],
    borderRadius: Layout.borderRadius.md,
    paddingVertical: Layout.spacing.sm,
    paddingHorizontal: Layout.spacing.sm,
  },
  sellConfirmText: {
    fontSize: 14,
  },
  analyzeButton: {
    backgroundColor: Colors.primary[500],
    flex: 1,
    borderRadius: 50,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  analyzeButtonSmall: {
    paddingVertical: 8,
    borderRadius: 25,
  },
  analyzeButtonTablet: {
    paddingVertical: 16,
    borderRadius: 60,
  },
  analyzeButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: 'white',
  },
  analyzeButtonTextSmall: {
    fontSize: 12,
  },
  analyzeButtonTextTablet: {
    fontSize: 18,
  },
  actionButtonSmall: {
    paddingVertical: 8,
    borderRadius: 25,
  },
  actionButtonTablet: {
    paddingVertical: 16,
    borderRadius: 60,
  },
  buttonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: 'white',
  },
  buttonTextSmall: {
    fontSize: 12,
  },
  buttonTextTablet: {
    fontSize: 18,
  },
  emptyPortfolio: {
    alignItems: 'center',
    padding: Layout.spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    ...Layout.shadows.small,
  },
  emptyPortfolioSmall: {
    padding: Layout.spacing.lg,
  },
  emptyPortfolioTablet: {
    padding: Layout.spacing.xxl,
    borderRadius: Layout.borderRadius.lg,
  },
  emptyPortfolioText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.neutral[600],
    marginBottom: Layout.spacing.xs,
  },
  emptyPortfolioTextSmall: {
    fontSize: 16,
  },
  emptyPortfolioTextTablet: {
    fontSize: 24,
  },
  emptyPortfolioSubtext: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[500],
  },
  emptyPortfolioSubtextSmall: {
    fontSize: 12,
  },
  emptyPortfolioSubtextTablet: {
    fontSize: 18,
  },
  analysisCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
  },
  analysisTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.text,
    marginBottom: Layout.spacing.md,
  },
  analysisMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.md,
  },
  analysisMetric: {
    flexGrow: 1,
    minWidth: '40%',
  },
  analysisLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
    marginBottom: 4,
  },
  analysisValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.text,
  },
  assetHistory: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Layout.spacing.md,
    paddingTop: Layout.spacing.md,
    gap: Layout.spacing.sm,
  },
  assetHistoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  assetHistoryText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 11,
    color: Colors.neutral[600],
  },
});