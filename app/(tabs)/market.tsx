import { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Pressable, Modal, TextInput, TouchableOpacity, Animated, useWindowDimensions } from 'react-native';
import Text from '@/src/components/LocalizedText';
import { TrendingUp, ArrowUpRight, Newspaper, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BaseColors from '@/src/constants/Colors';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';
import Layout from '@/src/constants/Layout';
import GameButton from '@/src/components/buttons/GameButton';
import { useMarketNews, type NewsItem } from '@/src/hooks/market/useMarketNews';
import { usePlayerFinances } from '@/src/hooks/finance/usePlayerFinances';
import { useMarketPrices } from '@/src/hooks/market/useMarketPrices';
import { useCompanyShares } from '@/src/hooks/useCompanyShares';
import MarketPriceChart from '@/src/components/charts/MarketPriceChart';
import InvestorActivity from '@/src/components/market/InvestorActivity';
import {
  getMarketPriceHistoryKey,
  useMarketPriceHistory,
} from '@/src/hooks/market/priceHistory';

interface Coin {
  id: string;
  name: string;
  emoji: string;
  price: number;
  change: number;
  changePeriod: '24h' | 'move';
  ticker: string;
  high_24h?: number;
  low_24h?: number;
  total_volume?: number;
  historyType?: 'coin' | 'stock';
  stripeIndex?: number;
}

const formatMoney = (num: number): string => {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(1)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(1)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(2)}`;
};

const CoinFlipAnimation = ({ visible }: { visible: boolean }) => {
  const flipAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      flipAnim.setValue(0);
      Animated.timing(flipAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const rotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!visible) return null;

  return (
    <View style={{ position: 'absolute', top: '40%', left: '45%', zIndex: 10 }}>
      <Animated.View
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: BaseColors.primary[500],
          justifyContent: 'center',
          alignItems: 'center',
          transform: [{ rotateY }],
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
        }}
      >
        <Text style={{ fontSize: 28, color: 'white', fontWeight: 'bold' }}>W</Text>
      </Animated.View>
    </View>
  );
};

export default function MarketScreen() {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const [selectedCoin, setSelectedCoin] = useState<Coin | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [activeTab, setActiveTab] = useState<'trading' | 'news' | 'stocks'>('trading');
  const [error, setError] = useState<string | null>(null);
  const [showCoinFlip, setShowCoinFlip] = useState(false);
  const [showWLCModal, setShowWLCModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { news, generateNews } = useMarketNews();
  const { balance, portfolio, buyCoin, sellCoin } = usePlayerFinances();

  const marketPrices = useMarketPrices();
  const companyShares = useCompanyShares();
  const selectedCoinName = selectedCoin?.name ?? null;
  const selectedHistoryType = selectedCoin?.historyType ?? null;
  const selectedHistoryKey = selectedCoin && selectedHistoryType
    ? getMarketPriceHistoryKey(selectedHistoryType, selectedCoin.id)
    : null;
  const selectedPriceHistory = useMarketPriceHistory(selectedHistoryKey);

  const { width } = useWindowDimensions();
  const isWide = width >= 600;
  const isCompactModal = width < 600;
  const isSmallScreen = width < 400;
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const parsedQuantity = Number(quantity);
  const estimatedTotal = selectedCoin && Number.isFinite(parsedQuantity) && parsedQuantity > 0
    ? formatMoney(selectedCoin.price * parsedQuantity)
    : '—';

  useEffect(() => {
    if (!selectedCoinName || !selectedHistoryType) return;
    const latestItems = selectedHistoryType === 'stock' ? companyShares : marketPrices;
    const latest = latestItems.find((item) => item.name === selectedCoinName);
    if (!latest || latest.price === selectedCoin?.price) return;
    const volume = selectedHistoryType === 'coin'
      ? marketPrices.find((item) => item.name === selectedCoinName)?.total_volume
      : undefined;

    setSelectedCoin((current) => {
      if (!current || current.name !== selectedCoinName || current.price === latest.price) return current;
      return {
        ...current,
        price: latest.price,
        change: selectedHistoryType === 'coin' && latest.priceChangePercentage24h != null
          ? latest.priceChangePercentage24h
          : latest.change,
        changePeriod: selectedHistoryType === 'coin' && latest.priceChangePercentage24h != null
          ? '24h'
          : 'move',
        high_24h: latest.high24h,
        low_24h: latest.low24h,
        total_volume: volume,
      };
    });
  }, [companyShares, marketPrices, selectedCoin?.price, selectedCoinName, selectedHistoryType]);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 1100, useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [pulseAnim]);

  const handleCoinPress = (coin: Coin) => {
    setSelectedCoin({ ...coin, historyType: activeTab === 'stocks' ? 'stock' : 'coin' });
    setQuantity('1');
    setError(null);
  };

  const handleTrade = async (type: 'buy' | 'sell') => {
    if (!selectedCoin) return;

    const inputQuantity = quantity;
    const amount = Number(inputQuantity);
    if (inputQuantity.includes('.') && inputQuantity.split('.')[1].length > 8) {
      setError('Quantity can have up to 8 decimal places.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Please enter a valid quantity');
      return;
    }

    const totalCost = selectedCoin.price * amount;

    try {
      if (type === 'buy') {
        if (balance < totalCost) {
          setError(`Not enough balance. You need $${totalCost.toFixed(2)}`);
          return;
        }
        await buyCoin(selectedCoin.name, amount, selectedCoin.price);
        if (activeTab === 'trading') generateNews(1);
      } else {
        await sellCoin(selectedCoin.name, amount, selectedCoin.price);
        if (activeTab === 'trading') generateNews(1);
      }
      setShowCoinFlip(true);
      setTimeout(() => {
        setShowCoinFlip(false);
        setSelectedCoin(null);
      }, 1000);
      setError(null);
    } catch (tradeError) {
      setError(tradeError instanceof Error ? tradeError.message : 'Could not complete the trade. Please try again.');
    }
  };

  const getPortfolioQuantity = (coinName: string): number => {
    const entry = portfolio[coinName];
    if (entry && typeof entry === 'object' && 'quantity' in entry && typeof entry.quantity === 'number') {
      return entry.quantity;
    }
    return 0;
  };

  const getTimeAgo = (timestamp: string | Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 60) {
      return `${minutes}m ago`;
    } else if (minutes < 1440) {
      return `${Math.floor(minutes / 60)}h ago`;
    } else {
      return `${Math.floor(minutes / 1440)}d ago`;
    }
  };

  const renderCoinCard = (coin: Coin) => {
    return (
      <Pressable
        key={coin.id}
        onPress={() => handleCoinPress(coin)}
        style={({ pressed, hovered }) => [
          styles.coinCardBase,
          isWide ? styles.coinCardWide : styles.coinCardNarrow,
          {
            backgroundColor: pressed || hovered
              ? Colors.secondary[50]
              : isWide && (coin.stripeIndex ?? 0) % 2 === 1
                ? Colors.background
                : Colors.card,
            borderColor: Colors.border,
          },
          isSmallScreen && styles.coinCardSmall,
        ]}
      >
        {isWide ? (
          <>
            {/* Name Column - Enhanced with better spacing */}
            <View style={styles.nameColumn}>
              <Text style={[styles.coinEmoji, isSmallScreen && styles.coinEmojiSmall]}>
                {coin.emoji}
              </Text>
              <View style={styles.coinNameContainer}>
                <Text style={[styles.coinName, isSmallScreen && styles.coinNameSmall]}>
                  {coin.name}
                </Text>
              </View>
            </View>

            {/* Symbol Column - Centered */}
            <View style={styles.symbolColumn}>
              <Text style={[styles.symbolText, isSmallScreen && styles.symbolTextSmall]}>
                {coin.ticker ? coin.ticker.toUpperCase() : coin.id?.slice(0, 4).toUpperCase() || 'N/A'}
              </Text>
            </View>

            {/* Price Column - Centered */}
            <View style={styles.priceColumn}>
              <Text style={[styles.priceText, isSmallScreen && styles.priceTextSmall]}>
                ${coin.price.toFixed(2)}
              </Text>
            </View>

            {/* Price change column */}
            <View style={styles.changeColumn}>
              <View style={[
                styles.changeContainer,
                { backgroundColor: coin.change >= 0 ? Colors.success[100] : Colors.error[100] }
              ]}>
                <Text style={[
                  styles.changeText,
                  { color: coin.change >= 0 ? Colors.success[700] : Colors.error[700] },
                  isSmallScreen && styles.changeTextSmall
                ]}>
                  {coin.change >= 0 ? '+' : ''}{coin.change.toFixed(2)}%
                </Text>
                <Text style={styles.changePeriodText}>{coin.changePeriod}</Text>
              </View>
            </View>

            {/* Volume Column - Centered */}
            <View style={styles.volumeColumn}>
              <Text style={[styles.volumeText, isSmallScreen && styles.volumeTextSmall]}>
                {coin.changePeriod === '24h' && coin.total_volume && coin.total_volume > 0
                  ? formatMoney(coin.total_volume)
                  : '—'}
              </Text>
            </View>
          </>
        ) : (
          <>
            {/* Mobile Layout - Enhanced */}
            <View style={styles.mobileHeader}>
              <Text style={[styles.coinEmoji, isSmallScreen && styles.coinEmojiSmall]}>
                {coin.emoji}
              </Text>
              <View style={styles.mobileNameContainer}>
                <Text style={[styles.coinName, isSmallScreen && styles.coinNameSmall]}>
                  {coin.name}
                </Text>
                <Text style={[styles.mobileSymbol, isSmallScreen && styles.mobileSymbolSmall]}>
                  {coin.ticker ? coin.ticker.toUpperCase() : coin.id?.slice(0, 4).toUpperCase() || 'N/A'}
                </Text>
              </View>
            </View>
            
            <View style={styles.mobileDetails}>
              <View style={styles.mobileRow}>
                <Text style={[styles.priceText, isSmallScreen && styles.priceTextSmall]}>
                  ${coin.price.toFixed(2)}
                </Text>
                <Text style={[styles.volumeText, isSmallScreen && styles.volumeTextSmall]}>
                  {coin.changePeriod === '24h' && coin.total_volume && coin.total_volume > 0
                    ? formatMoney(coin.total_volume)
                    : '—'}
                </Text>
              </View>
              <View style={styles.mobileRow}>
                <View style={[
                  styles.changeContainer,
                  { backgroundColor: coin.change >= 0 ? Colors.success[100] : Colors.error[100] }
                ]}>
                  <Text style={[
                    styles.changeText,
                    { color: coin.change >= 0 ? Colors.success[700] : Colors.error[700] },
                    isSmallScreen && styles.changeTextSmall
                  ]}>
                    {coin.change >= 0 ? '+' : ''}{coin.change.toFixed(2)}%
                  </Text>
                  <Text style={styles.changePeriodText}>{coin.changePeriod}</Text>
                </View>
              </View>
            </View>
          </>
        )}
      </Pressable>
    );
  };

  const renderNewsCard = (item: NewsItem) => {
    const getImpactStyle = () => {
      switch (item.type) {
        case 'positive':
          return styles.positiveImpact;
        case 'negative':
          return styles.negativeImpact;
        default:
          return styles.neutralImpact;
      }
    };

    return (
      <View key={item.id} style={[styles.newsCard, isSmallScreen && styles.newsCardSmall]}>
        <View style={styles.newsHeader}>
          <View style={styles.newsHeaderLeft}>
            <Text style={[styles.newsEmoji, isSmallScreen && styles.newsEmojiSmall]}>
              {item.emoji}
            </Text>
            <Text style={[styles.newsCoin, isSmallScreen && styles.newsCoinSmall]}>
              {item.coin}
            </Text>
          </View>
          <Text style={[styles.newsTimestamp, isSmallScreen && styles.newsTimestampSmall]}>
            {getTimeAgo(item.timestamp)}
          </Text>
        </View>
        <Text style={[styles.newsHeadline, getImpactStyle(), isSmallScreen && styles.newsHeadlineSmall]}>
          {item.headline}
        </Text>
        <Text style={[styles.newsImpact, getImpactStyle(), isSmallScreen && styles.newsImpactSmall]}>
          {item.impact > 0 ? '+' : ''}{item.impact}% Impact
        </Text>
        <Text style={styles.newsReaction}>
          {item.applied ? 'Market reaction applied' : 'Price update pending'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <CoinFlipAnimation visible={showCoinFlip} />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <View style={[styles.header, isSmallScreen && styles.headerSmall]}>
          <Text style={[styles.title, isSmallScreen && styles.titleSmall]}>Market</Text>
          <TouchableOpacity style={styles.wlcButton} onPress={() => setShowWLCModal(true)}>
            <Text style={[styles.wlcButtonText, isSmallScreen && styles.wlcButtonTextSmall]}>
              🔍 Learn about WLC
            </Text>
          </TouchableOpacity>
          <Text style={[styles.subtitle, isSmallScreen && styles.subtitleSmall]}>
            Explore coins and stocks, follow market moves.
          </Text>
          <Text style={[styles.balance, isSmallScreen && styles.balanceSmall]}>
            💰 Balance: {formatMoney(balance)}
          </Text>
        </View>

        <View style={[styles.marketHero, isSmallScreen && styles.marketHeroSmall]}>
          <View style={styles.marketHeroTop}>
            <View style={styles.marketHeroCopy}>
              <View style={styles.marketEyebrowRow}>
                <Animated.View
                  style={[
                    styles.liveDot,
                    {
                      opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
                      transform: [{
                        scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.12] }),
                      }],
                    },
                  ]}
                />
                <Text style={styles.marketEyebrow}>THE MARKET GARDEN</Text>
              </View>
              <Text style={[styles.marketHeroTitle, isSmallScreen && styles.marketHeroTitleSmall]}>
                Let good ideas grow.
              </Text>
              <Text style={[styles.marketHeroCaption, isSmallScreen && styles.marketHeroCaptionSmall]}>
                Make thoughtful moves across coins and company stocks.
              </Text>
            </View>
            <Text style={styles.marketHeroPlant}>🪴</Text>
          </View>
          <View style={styles.marketHeroFooter}>
            <Text style={styles.marketHeroCount}>{marketPrices.length} coins</Text>
            <Text style={styles.marketHeroSeparator}>·</Text>
            <Text style={styles.marketHeroCount}>{companyShares.length} stocks</Text>
            <Text style={styles.marketHeroHint}>
              {isSmallScreen ? 'Live + simulated' : 'Live references · simulated moves'}
            </Text>
          </View>
        </View>

        <InvestorActivity />

        <View style={[styles.tabContainer, isSmallScreen && styles.tabContainerSmall]}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'trading' && styles.activeTab]}
            onPress={() => setActiveTab('trading')}
          >
            <TrendingUp size={isSmallScreen ? 16 : 20} color={activeTab === 'trading' ? Colors.primary[600] : Colors.neutral[400]} />
            <Text style={[styles.tabText, activeTab === 'trading' && styles.activeTabText, isSmallScreen && styles.tabTextSmall]}>
              Trading
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'news' && styles.activeTab]}
            onPress={() => setActiveTab('news')}
          >
            <Newspaper size={isSmallScreen ? 16 : 20} color={activeTab === 'news' ? Colors.primary[600] : Colors.neutral[400]} />
            <Text style={[styles.tabText, activeTab === 'news' && styles.activeTabText, isSmallScreen && styles.tabTextSmall]}>
              News
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'stocks' && styles.activeTab]}
            onPress={() => setActiveTab('stocks')}
          >
            <ArrowUpRight size={isSmallScreen ? 16 : 20} color={activeTab === 'stocks' ? Colors.primary[600] : Colors.neutral[400]} />
            <Text style={[styles.tabText, activeTab === 'stocks' && styles.activeTabText, isSmallScreen && styles.tabTextSmall]}>
              Stocks
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'trading' ? (
          <View style={styles.section}>
            {news.length > 0 && (
              <View style={[styles.trendingBanner, isSmallScreen && styles.trendingBannerSmall]}>
                <TrendingUp size={isSmallScreen ? 20 : 24} color={Colors.warning[600]} style={styles.trendingIcon} />
                <Text style={[styles.trendingText, isSmallScreen && styles.trendingTextSmall]}>
                  Trending: {news[0].coin} {news[0].impact > 0 ? '+' : ''}{news[0].impact}% · {news[0].applied ? 'price updated' : 'impact pending'}
                </Text>
              </View>
            )}

            <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
              💱 Available Tokens
            </Text>

            {/* Category Filter */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {['All', 'Meme', 'Stable', 'Utility', 'Meta', 'Layer1', 'DEX', 'GameFi'].map(category => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryButton,
                    selectedCategory === category && styles.categoryButtonActive,
                    isSmallScreen && styles.categoryButtonSmall
                  ]}
                  onPress={() => setSelectedCategory(category)}
                >
                  <Text style={[
                    styles.categoryButtonText,
                    selectedCategory === category && styles.categoryButtonTextActive,
                    isSmallScreen && styles.categoryButtonTextSmall
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Enhanced Table Header - Only show on wide screens */}
            {isWide && (
              <View style={styles.tableHeader}>
                <View style={styles.nameColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Name</Text>
                </View>
                <View style={styles.symbolColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Symbol</Text>
                </View>
                <View style={styles.priceColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Price</Text>
                </View>
                <View style={styles.changeColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Change</Text>
                </View>
                <View style={styles.volumeColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>24h Volume</Text>
                </View>
              </View>
            )}
            
            {/* Mobile Header */}
            {!isWide && (
              <View style={styles.mobileTableHeader}>
                <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Tokens</Text>
                <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>24h Volume</Text>
              </View>
            )}
            
            <View style={[styles.coinList, !isWide && styles.coinListNarrow]}>
              {(() => {
                const filteredTokens = marketPrices.filter(
                  coin => selectedCategory === 'All' || (coin.category === selectedCategory)
                );
                return filteredTokens
                  .sort((a, b) => b.price - a.price)
                  .map((coin, stripeIndex) => renderCoinCard({
                        id: String(coin.id ?? ''),
                        name: coin.name,
                        emoji: coin.emoji ?? '🪙',
                        price: coin.price,
                        change: coin.priceChangePercentage24h ?? coin.change,
                        changePeriod: coin.priceChangePercentage24h != null ? '24h' : 'move',
                        ticker: coin.ticker ?? coin.id ?? '',
                        high_24h: coin.high24h,
                        low_24h: coin.low24h,
                        total_volume: coin.total_volume,
                        stripeIndex,
                      }));
              })()}
            </View>
          </View>
        ) : activeTab === 'news' ? (
          <View style={styles.newsList}>
            {news.length > 0 ? (
              news.map(renderNewsCard)
            ) : (
              <View style={[styles.emptyNews, isSmallScreen && styles.emptyNewsSmall]}>
                <Text style={[styles.emptyNewsText, isSmallScreen && styles.emptyNewsTextSmall]}>
                  No market news yet.
                </Text>
                <Text style={[styles.emptyNewsSubtext, isSmallScreen && styles.emptyNewsSubtextSmall]}>
                  Make some trades to generate news!
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleSmall]}>
              📊 Market Stocks
            </Text>
            
            {/* Stock Table Header */}
            {isWide && (
              <View style={styles.tableHeader}>
                <View style={styles.nameColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Name</Text>
                </View>
                <View style={styles.symbolColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Symbol</Text>
                </View>
                <View style={styles.priceColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Price</Text>
                </View>
                <View style={styles.changeColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Change</Text>
                </View>
                <View style={styles.volumeColumn}>
                  <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Volume</Text>
                </View>
              </View>
            )}
            
            {!isWide && (
              <View style={styles.mobileTableHeader}>
                <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Stocks</Text>
                <Text style={[styles.headerText, isSmallScreen && styles.headerTextSmall]}>Volume</Text>
              </View>
            )}
            
            <View style={[styles.coinList, !isWide && styles.coinListNarrow]}>
              {companyShares && companyShares.length > 0 ? (
                companyShares.map((share, stripeIndex) => renderCoinCard({
                      id: String(share.id ?? ''),
                      name: share.name,
                      ticker: share.ticker ?? '',
                      emoji: share.emoji ?? '🏢',
                      price: share.price,
                      change: share.change,
                      changePeriod: 'move',
                      high_24h: share.high24h,
                      low_24h: share.low24h,
                      stripeIndex,
                    }))
              ) : companyShares ? (
                <Text style={[styles.noDataText, isSmallScreen && styles.noDataTextSmall]}>
                  No stock data available.
                </Text>
              ) : (
                <Text style={[styles.loadingText, isSmallScreen && styles.loadingTextSmall]}>
                  Loading stock data...
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Trade Modal */}
      <Modal
        visible={!!selectedCoin}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedCoin(null)}
      >
        {selectedCoin && (
          <View style={[styles.modalContainer, isCompactModal && styles.modalContainerCompact]}>
            <View style={[styles.modalSheet, isCompactModal && styles.modalSheetCompact]}>
              <ScrollView
                style={styles.modalScrollView}
                contentContainerStyle={[styles.modalContent, isSmallScreen && styles.modalContentSmall]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
              <View style={styles.modalHeader}>
                <View style={styles.modalTokenInfo}>
                  <Text style={[styles.modalEmoji, isSmallScreen && styles.modalEmojiSmall]}>
                    {selectedCoin.emoji || '🪙'}
                  </Text>
                  <Text numberOfLines={1} style={[styles.modalTokenName, isSmallScreen && styles.modalTokenNameSmall]}>
                    {selectedCoin.name}
                  </Text>
                  <Text style={[styles.modalTokenSymbol, isSmallScreen && styles.modalTokenSymbolSmall]}>
                    ({selectedCoin.ticker ? selectedCoin.ticker.toUpperCase() : ''})
                  </Text>
                </View>
                <Pressable
                  style={styles.modalCloseButton}
                  onPress={() => setSelectedCoin(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Close trade details"
                >
                  <X size={20} color={Colors.primary[700]} />
                </Pressable>
              </View>
              
              <View style={[styles.modalStatsCard, isSmallScreen && styles.modalStatsCardSmall]}>
                <Text style={[styles.modalPrice, isSmallScreen && styles.modalPriceSmall]}>
                  ${selectedCoin.price.toFixed(2)}
                </Text>
                
                <View style={[styles.modalStatsGrid, isSmallScreen && styles.modalStatsGridSmall]}>
                  <View style={styles.modalStatItem}>
                    <Text style={[styles.modalStatLabel, isSmallScreen && styles.modalStatLabelSmall]}>
                      {selectedCoin.historyType === 'stock' ? 'Session High' : '24h High'}
                    </Text>
                    <Text style={[styles.modalStatValue, styles.modalStatValuePositive, isSmallScreen && styles.modalStatValueSmall]}>
                      {typeof selectedCoin.high_24h === 'number' && Number.isFinite(selectedCoin.high_24h)
                        ? `$${selectedCoin.high_24h.toFixed(2)}`
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.modalStatItem}>
                    <Text style={[styles.modalStatLabel, isSmallScreen && styles.modalStatLabelSmall]}>
                      {selectedCoin.historyType === 'stock' ? 'Session Low' : '24h Low'}
                    </Text>
                    <Text style={[styles.modalStatValue, styles.modalStatValueNegative, isSmallScreen && styles.modalStatValueSmall]}>
                      {typeof selectedCoin.low_24h === 'number' && Number.isFinite(selectedCoin.low_24h)
                        ? `$${selectedCoin.low_24h.toFixed(2)}`
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.modalStatItem}>
                    <Text style={[styles.modalStatLabel, isSmallScreen && styles.modalStatLabelSmall]}>
                      {selectedCoin.changePeriod === '24h' ? '24h Volume' : 'Volume'}
                    </Text>
                    <Text style={[styles.modalStatValue, isSmallScreen && styles.modalStatValueSmall]}>
                      {selectedCoin.changePeriod === '24h' &&
                      typeof selectedCoin.total_volume === 'number' &&
                      Number.isFinite(selectedCoin.total_volume) &&
                      selectedCoin.total_volume > 0
                        ? formatMoney(selectedCoin.total_volume)
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.modalStatItem}>
                    <Text style={[styles.modalStatLabel, isSmallScreen && styles.modalStatLabelSmall]}>
                      {selectedCoin.changePeriod === '24h' ? '24h Change' : 'Latest Move'}
                    </Text>
                    <Text style={[
                      styles.modalStatValue,
                      selectedCoin.change >= 0 ? styles.modalStatValuePositive : styles.modalStatValueNegative,
                      isSmallScreen && styles.modalStatValueSmall
                    ]}>
                      {selectedCoin.change >= 0 ? '+' : ''}{selectedCoin.change}%
                    </Text>
                  </View>
                </View>
                
                <MarketPriceChart
                  history={selectedPriceHistory}
                  currentPrice={selectedCoin.price}
                />
              </View>
              
              <View style={[
                styles.inputContainer,
                isCompactModal && styles.inputContainerCompact,
                isSmallScreen && styles.inputContainerSmall,
              ]}>
                <Text style={[styles.inputLabel, isSmallScreen && styles.inputLabelSmall]}>Quantity</Text>
                <TextInput
                  style={[
                    styles.input,
                    isCompactModal && styles.inputCompact,
                    isSmallScreen && styles.inputSmall,
                  ]}
                  value={quantity}
                  onChangeText={(value) => {
                    setQuantity(value);
                    setError(null);
                  }}
                  keyboardType="numeric"
                  placeholder="Enter amount"
                />
              </View>
              </ScrollView>
              <View
                style={[
                  styles.modalActionBar,
                  isSmallScreen && styles.modalActionBarSmall,
                  isCompactModal && { paddingBottom: Math.max(insets.bottom, Layout.spacing.md) },
                ]}
              >
                {error && (
                  <Text style={[styles.errorText, isSmallScreen && styles.errorTextSmall]}>{error}</Text>
                )}
                <View style={styles.modalFooterSummary}>
                  <View style={styles.modalFooterSummaryItem}>
                    <Text style={[styles.modalSummaryLabel, isSmallScreen && styles.modalSummaryLabelSmall]}>
                      Total Cost
                    </Text>
                    <Text style={[styles.modalSummaryValue, isSmallScreen && styles.modalSummaryValueSmall]}>
                      {estimatedTotal}
                    </Text>
                  </View>
                  <View style={styles.modalFooterSummaryItem}>
                    <Text style={[styles.modalSummaryLabel, isSmallScreen && styles.modalSummaryLabelSmall]}>
                      Balance
                    </Text>
                    <Text style={[styles.modalSummaryValue, isSmallScreen && styles.modalSummaryValueSmall]}>
                      {formatMoney(balance)}
                    </Text>
                  </View>
                  <View style={styles.modalFooterSummaryItem}>
                    <Text style={[styles.modalSummaryLabel, isSmallScreen && styles.modalSummaryLabelSmall]}>
                      Owned
                    </Text>
                    <Text style={[styles.modalSummaryValue, isSmallScreen && styles.modalSummaryValueSmall]}>
                      {getPortfolioQuantity(selectedCoin.name)}
                    </Text>
                  </View>
                </View>
                <View style={[styles.modalButtonRow, isSmallScreen && styles.modalButtonRowSmall]}>
                  <GameButton
                    title="💸 Buy"
                    variant="success"
                    containerStyle={styles.modalTradeActionContainer}
                    style={[styles.modalTradeAction, isSmallScreen && styles.modalTradeActionSmall]}
                    textStyle={[styles.modalButtonText, isSmallScreen && styles.modalButtonTextSmall]}
                    onPress={() => handleTrade('buy')}
                  />
                  <GameButton
                    title="📉 Sell"
                    variant="danger"
                    containerStyle={styles.modalTradeActionContainer}
                    style={[styles.modalTradeAction, isSmallScreen && styles.modalTradeActionSmall]}
                    textStyle={[styles.modalButtonText, isSmallScreen && styles.modalButtonTextSmall]}
                    onPress={() => handleTrade('sell')}
                    disabled={getPortfolioQuantity(selectedCoin.name) === 0}
                  />
                </View>
              </View>
            </View>
          </View>
        )}
      </Modal>

      {/* WLC Info Modal */}
      <Modal
        visible={showWLCModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowWLCModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.wlcModalContent, isSmallScreen && styles.wlcModalContentSmall]}>
            <Text style={[styles.wlcModalTitle, isSmallScreen && styles.wlcModalTitleSmall]}>
              🚀 Wallnance Coin (WLC)
            </Text>
            <Text style={[styles.wlcModalSubtitle, isSmallScreen && styles.wlcModalSubtitleSmall]}>
              In-game currency
            </Text>
            <Text style={[styles.wlcModalDescription, isSmallScreen && styles.wlcModalDescriptionSmall]}>
              🪙 WLC is an in-game currency earned through learning rewards and point exchanges. It has no real-world value and cannot be traded outside the game.
            </Text>
            <Text style={[styles.wlcModalDescription, isSmallScreen && styles.wlcModalDescriptionSmall]}>
              🎁 Earn WLC by completing lessons and claiming rewards.
            </Text>
            <GameButton
              title="Close"
              onPress={() => setShowWLCModal(false)}
              variant="outline"
              style={styles.wlcCloseButton}
            />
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
  marketHero: {
    backgroundColor: Colors.primary[50],
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.primary[200],
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.lg,
  },
  marketHeroSmall: {
    padding: Layout.spacing.md,
  },
  marketHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  marketHeroCopy: { flex: 1 },
  marketEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.sm,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.success[500],
    marginRight: Layout.spacing.xs,
  },
  marketEyebrow: {
    fontFamily: 'Nunito-Bold',
    color: Colors.secondary[700],
    fontSize: 10,
    letterSpacing: 1.1,
  },
  marketHeroTitle: {
    fontFamily: 'Nunito-Bold',
    color: Colors.text,
    fontSize: 24,
  },
  marketHeroTitleSmall: { fontSize: 20 },
  marketHeroCaption: {
    fontFamily: 'Nunito-Regular',
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: Layout.spacing.xs,
  },
  marketHeroCaptionSmall: { fontSize: 12, lineHeight: 17 },
  marketHeroPlant: {
    fontSize: 40,
    marginLeft: Layout.spacing.sm,
  },
  marketHeroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.primary[200],
    marginTop: Layout.spacing.md,
    paddingTop: Layout.spacing.sm,
  },
  marketHeroCount: {
    fontFamily: 'Nunito-Bold',
    color: Colors.primary[700],
    fontSize: 12,
  },
  marketHeroSeparator: {
    color: Colors.primary[400],
    marginHorizontal: Layout.spacing.xs,
  },
  marketHeroHint: {
    fontFamily: 'Nunito-Regular',
    color: Colors.textSecondary,
    fontSize: 11,
    marginLeft: 'auto',
  },
  wlcButton: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  wlcButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.primary[600],
  },
  wlcButtonTextSmall: {
    fontSize: 12,
  },
  subtitle: {
    fontFamily: 'Nunito-Regular',
    fontSize: 18,
    color: Colors.neutral[600],
  },
  subtitleSmall: {
    fontSize: 14,
  },
  balance: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.primary[600],
    marginTop: Layout.spacing.md,
  },
  balanceSmall: {
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    padding: Layout.spacing.xs,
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
    gap: Layout.spacing.sm,
    paddingVertical: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
  },
  activeTab: {
    backgroundColor: Colors.secondary[100],
  },
  tabText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.neutral[400],
  },
  tabTextSmall: {
    fontSize: 14,
  },
  activeTabText: {
    color: Colors.primary[600],
  },
  section: {
    marginBottom: Layout.spacing.xl,
  },
  sectionTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 20,
    color: Colors.primary[600],
    marginBottom: Layout.spacing.md,
  },
  sectionTitleSmall: {
    fontSize: 18,
  },
  trendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warning[100],
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    marginBottom: Layout.spacing.xl,
    ...Layout.shadows.small,
  },
  trendingBannerSmall: {
    padding: Layout.spacing.sm,
    marginBottom: Layout.spacing.lg,
  },
  trendingIcon: {
    marginRight: Layout.spacing.sm,
  },
  trendingText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.warning[700],
  },
  trendingTextSmall: {
    fontSize: 14,
  },
  categoryScroll: {
    marginVertical: 12,
    paddingHorizontal: 16,
  },
  categoryButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: Colors.neutral[200],
    marginRight: 8,
  },
  categoryButtonSmall: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  categoryButtonActive: {
    backgroundColor: Colors.primary[600],
  },
  categoryButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.neutral[800],
  },
  categoryButtonTextSmall: {
    fontSize: 12,
  },
  categoryButtonTextActive: {
    color: Colors.primary[50],
  },
  // Enhanced table header with better styling
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary[200],
    backgroundColor: Colors.primary[50],
    borderTopLeftRadius: Layout.borderRadius.md,
    borderTopRightRadius: Layout.borderRadius.md,
    marginBottom: 2,
  },
  mobileTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary[200],
    backgroundColor: Colors.primary[50],
    borderTopLeftRadius: Layout.borderRadius.md,
    borderTopRightRadius: Layout.borderRadius.md,
    marginBottom: 2,
  },
  headerText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.primary[700],
    textAlign: 'center',
  },
  headerTextSmall: {
    fontSize: 12,
  },
  // Enhanced column definitions with perfect centering
  nameColumn: {

    flexDirection: 'row',
    alignItems: 'center',
    width: 180,
    paddingRight: 8,
  },
  symbolColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
  },
  priceColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  changeColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  volumeColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  coinList: {
    backgroundColor: Colors.card,
    borderBottomLeftRadius: Layout.borderRadius.md,
    borderBottomRightRadius: Layout.borderRadius.md,
    overflow: 'hidden',
    ...Layout.shadows.small,
  },
  coinListNarrow: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    overflow: 'visible',
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  coinCardBase: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  coinCardSmall: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  coinCardWide: {
    flexDirection: 'row',
    alignItems: 'center',

    justifyContent: 'space-between', // distribute columns evenly across the row

  },
  coinCardNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    marginBottom: Layout.spacing.sm,
    borderWidth: 1,
    borderRadius: Layout.borderRadius.md,
  },
  // Coin display elements
  coinEmoji: {
    fontSize: 22,
    marginRight: 8,
  },
  coinEmojiSmall: {
    fontSize: 18,
  },
  coinNameContainer: {
    flex: 1,
  },
  coinName: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.neutral[900],
  },
  coinNameSmall: {
    fontSize: 14,
  },
  symbolText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 14,
    color: Colors.neutral[600],
    textAlign: 'center',
  },
  symbolTextSmall: {
    fontSize: 12,
  },
  priceText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: Colors.neutral[800],
    textAlign: 'center',
  },
  priceTextSmall: {
    fontSize: 12,
  },
  // Enhanced change display with background
  changeContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  changeText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    textAlign: 'center',
  },
  changeTextSmall: {
    fontSize: 10,
  },
  changePeriodText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 9,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  volumeText: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 13,
    color: Colors.neutral[600],
    textAlign: 'center',
  },
  volumeTextSmall: {
    fontSize: 11,
  },
  // Mobile layout styles
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  mobileNameContainer: {
    flex: 1,
  },
  mobileSymbol: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[600],
  },
  mobileSymbolSmall: {
    fontSize: 12,
  },
  mobileDetails: {
    width: '100%',
  },
  mobileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  // News styles
  newsList: {
    gap: Layout.spacing.md,
  },
  newsCard: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.lg,
    ...Layout.shadows.small,
  },
  newsCardSmall: {
    padding: Layout.spacing.md,
  },
  newsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.md,
  },
  newsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  newsEmoji: {
    fontSize: 24,
  },
  newsEmojiSmall: {
    fontSize: 20,
  },
  newsCoin: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.primary[600],
  },
  newsCoinSmall: {
    fontSize: 14,
  },
  newsTimestamp: {
    fontFamily: 'Nunito-Regular',
    fontSize: 12,
    color: Colors.neutral[500],
  },
  newsTimestampSmall: {
    fontSize: 10,
  },
  newsHeadline: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: Layout.spacing.xs,
  },
  newsHeadlineSmall: {
    fontSize: 14,
  },
  newsImpact: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
  },
  newsImpactSmall: {
    fontSize: 12,
  },
  newsReaction: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 11,
    color: Colors.neutral[500],
    marginTop: 4,
  },
  positiveImpact: {
    color: Colors.success[600],
  },
  negativeImpact: {
    color: Colors.error[600],
  },
  neutralImpact: {
    color: Colors.neutral[600],
  },
  emptyNews: {
    alignItems: 'center',
    padding: Layout.spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.md,
    ...Layout.shadows.small,
  },
  emptyNewsSmall: {
    padding: Layout.spacing.lg,
  },
  emptyNewsText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 18,
    color: Colors.neutral[600],
    marginBottom: Layout.spacing.xs,
  },
  emptyNewsTextSmall: {
    fontSize: 16,
  },
  emptyNewsSubtext: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.neutral[500],
  },
  emptyNewsSubtextSmall: {
    fontSize: 12,
  },
  noDataText: {
    textAlign: 'center',
    color: Colors.neutral[500],
    marginTop: 12,
    fontSize: 14,
  },
  noDataTextSmall: {
    fontSize: 12,
  },
  loadingText: {
    textAlign: 'center',
    color: Colors.neutral[400],
    marginTop: 12,
    fontSize: 14,
  },
  loadingTextSmall: {
    fontSize: 12,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: Layout.spacing.lg,
  },
  modalContainerCompact: {
    justifyContent: 'flex-end',
    alignItems: 'stretch',
    padding: 0,
  },
  modalSheet: {
    width: '90%',
    maxWidth: 450,
    maxHeight: '90%',
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    overflow: 'hidden',
    ...Layout.shadows.large,
  },
  modalSheetCompact: {
    width: '100%',
    maxWidth: '100%',
    maxHeight: '92%',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  modalScrollView: {
    flexShrink: 1,
  },
  modalContent: {
    padding: Layout.spacing.xl,
  },
  modalContentSmall: {
    padding: Layout.spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  modalTokenInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.primary[50],
    borderWidth: 1,
    borderColor: Colors.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmoji: {
    fontSize: 32,
  },
  modalEmojiSmall: {
    fontSize: 28,
  },
  modalTokenName: {
    fontFamily: 'Nunito-Bold',
    fontSize: 22,
    color: Colors.primary[700],
  },
  modalTokenNameSmall: {
    fontSize: 18,
  },
  modalTokenSymbol: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.neutral[600],
  },
  modalTokenSymbolSmall: {
    fontSize: 14,
  },
  modalStatsCard: {
    backgroundColor: Colors.neutral[50],
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
    ...Layout.shadows.small,
    alignItems: 'center',
  },
  modalStatsCardSmall: {
    padding: 9,
    marginBottom: 8,
  },
  modalPrice: {
    fontFamily: 'Nunito-Bold',
    fontSize: 26,
    color: Colors.primary[500],
    marginBottom: 6,
    textAlign: 'center',
  },
  modalPriceSmall: {
    fontSize: 22,
  },
  modalStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  modalStatsGridSmall: {
    gap: 4,
    marginBottom: 2,
  },
  modalStatItem: {
    alignItems: 'center',
    minWidth: '45%',
    marginBottom: 4,
  },
  modalStatLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 13,
    color: Colors.neutral[700],
    textAlign: 'center',
  },
  modalStatLabelSmall: {
    fontSize: 11,
  },
  modalStatValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 15,
    textAlign: 'center',
  },
  modalStatValueSmall: {
    fontSize: 13,
  },
  modalStatValuePositive: {
    color: Colors.success[600],
  },
  modalStatValueNegative: {
    color: Colors.error[600],
  },
  inputContainer: {
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  inputContainerSmall: {
    gap: Layout.spacing.xs,
    marginBottom: Layout.spacing.xs,
  },
  inputContainerCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
    marginBottom: Layout.spacing.sm,
  },
  inputLabel: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: Colors.neutral[600],
  },
  inputLabelSmall: {
    fontSize: 14,
  },
  input: {
    fontFamily: 'Nunito-Regular',
    backgroundColor: Colors.neutral[100],
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    fontSize: 18,
    color: Colors.neutral[800],
    borderWidth: 1,
    borderColor: Colors.neutral[300],
    ...Layout.shadows.small,
  },
  inputSmall: {
    paddingVertical: Layout.spacing.xs,
    paddingHorizontal: Layout.spacing.sm,
    fontSize: 16,
  },
  inputCompact: {
    flex: 1,
    minWidth: 0,
  },
  errorText: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.error[600],
    textAlign: 'center',
    marginBottom: Layout.spacing.md,
  },
  errorTextSmall: {
    fontSize: 12,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  modalButtonRowSmall: {
    gap: Layout.spacing.sm,
    marginTop: Layout.spacing.xs,
  },
  modalActionBar: {
    paddingHorizontal: Layout.spacing.xl,
    paddingTop: Layout.spacing.md,
    paddingBottom: Layout.spacing.lg,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalActionBarSmall: {
    paddingHorizontal: Layout.spacing.md,
    paddingTop: Layout.spacing.sm,
    paddingBottom: Layout.spacing.md,
  },
  modalFooterSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Layout.spacing.xs,
  },
  modalFooterSummaryItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  modalTradeActionContainer: {
    flex: 1,
  },
  modalTradeAction: {
    width: '100%',
    minHeight: 44,
    paddingVertical: Layout.spacing.sm,
    paddingHorizontal: Layout.spacing.xs,
  },
  modalTradeActionSmall: {
    minHeight: 44,
  },
  modalButtonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 15,
    textAlign: 'center',
  },
  modalButtonTextSmall: {
    fontSize: 14,
  },
  modalSummaryLabel: {
    fontFamily: 'Nunito-Regular',
    fontSize: 13,
    color: Colors.neutral[600],
    textAlign: 'center',
  },
  modalSummaryLabelSmall: {
    fontSize: 11,
  },
  modalSummaryValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: 15,
    color: Colors.primary[700],
    textAlign: 'center',
  },
  modalSummaryValueSmall: {
    fontSize: 13,
  },
  wlcCloseButton: {
    marginTop: Layout.spacing.sm,
  },
  // WLC Modal styles
  wlcModalContent: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius.lg,
    width: '90%',
    maxWidth: 450,
    padding: Layout.spacing.xl,
    gap: Layout.spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.accent[400],
    shadowColor: '#51412F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 10,
  },
  wlcModalContentSmall: {
    width: '95%',
    padding: Layout.spacing.lg,
  },
  wlcModalTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 22,
    color: Colors.text,
    textAlign: 'center',
  },
  wlcModalTitleSmall: {
    fontSize: 18,
  },
  wlcModalSubtitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.sm,
    letterSpacing: 0.4,
  },
  wlcModalSubtitleSmall: {
    fontSize: 14,
  },
  wlcModalDescription: {
    fontFamily: 'Nunito-Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: Layout.spacing.sm,
    letterSpacing: 0.1,
  },
  wlcModalDescriptionSmall: {
    fontSize: 12,
    lineHeight: 18,
  },
});
