📦 Wallnance Tycoon – Changelog
[Unreleased]

👥 Replaced the name-only player picker with independent local save profiles. Each town now has separate finance, portfolio, WLC, learning, challenge, reward, settings, event-progress, avatar, and shop data. Existing device data migrates into the active legacy profile; additional legacy names start as clean towns.

🖼️ Login now displays each saved profile's own avatar, including shop-unlocked seasonal characters, instead of using the same sprout placeholder. Profile avatar changes sync to the selected profile record.

🐛 Fixed StartupScreen missing its raw AsyncStorage import while loading the active profile identifier; caught during web preview validation.

✅ Web preview verified Alpha and Beta load through separate save slots, a new Gamma town starts with default funds and 0 lessons/points/WLC, and the login picker renders distinct pixel-character SVGs for saved profiles. Alpha's selected avatar is stored on its own profile, independently of Beta. Shop-equipped avatars also update the login-list avatar record.

🛍️ Added Mochi's Cozy Shop with permanent WLC cosmetics: two original seasonal profile avatars, a frosted profile frame, and two cozy interface themes. Music is not included in the shop.

🔧 Fixed shop purchase buttons remaining disabled by checking the settings hook's actual loading state. Cosmetic purchase now checks ownership and saves the WLC deduction and owned item together, preventing duplicate purchases and reducing partial-save risk. Preview checks showed Snow Mochi deducting 5 WLC and equipping, and a 5-WLC purchase with only 1 WLC being rejected without changing the wallet; these UI checks were before the final atomic-save refactor. The final refactor passes the Expo web export.

🔜 Next: verify legacy-save migration plus cosmetic purchase, theme, avatar, and frame persistence after reload and logout/login; then check the same profile flow in a native build.

[v1.10.0] - 2026-12-15 · Christmas Edition

🐾 Added Mochi's animated tutorial dialogue with an original retro pixel voice effect that follows the Sound Effects setting.

🎨 Replaced the default app icon and favicon with a custom Mochi-and-seedling coin logo in the game's cozy palette.

🎄 Added a December-only Winter Festival with gentle snowfall on Home and Events, a soft four-track holiday music rotation controlled by the Music setting (Save-Me-Pie, The Simplest Things, Jingle Bells/Silent Night instrumentals, and the original Wallnance theme), daily ornament challenges, and a one-time festive badge plus 2,500-coin gift. The seasonal effects and music automatically switch off after December, including when the app remains open across New Year.

🕰️ Standardized the visible calendar and date resets around the player's local time: the accelerated decorative game clock is replaced with the local date, daily challenges roll over at local midnight, and daily/monthly tracking uses the same local calendar.

📈 Added six distinct NPC investor personalities whose simulated orders react to coin trends, nudge simulated coin prices, and appear one at a time in Market activity.

🎓 Added Company Stock Fundamentals and Market News & Sentiment quests with six lessons total. New quests are added to existing saved progress, and daily challenges refresh when a new local day begins.

🌏 Added Myanmar Unicode as a language option, including Burmese translations for core settings/navigation, all learning lessons, key takeaways, practice scenarios, Mochi's tutorial, and NPC activity.

👤 Added locally saved pixel-art profile avatars and made profile-name edits sync across the home screen, saved-player list, and game data. Removed the duplicate name editor from Settings.

⚙ Marked Competitor AI Difficulty as Coming Soon while the competitor feature is postponed.

[v1.9.0] - 2026-12-14
🧺 Added direct selling from Assets with a quantity editor, sell-all shortcut, proceeds estimate, input validation, and visible trade errors. Players can now sell partial or full holdings without searching for them in Market.

🌿 Cozy Tycoon World Refresh

Redesigned the startup experience with a cozy town welcome, gentle floating animation, saved-player selection, and a clear way to begin a new town. Added a new original 32-second garden-inspired instrumental that follows the music setting and loops during play.

Added 10 fictional crypto assets and 10 new fictional company stocks. Stock prices now move continuously in one shared local simulation, updating portfolio valuation across screens without relying on an inactive third-party API key.

Added a live market-garden overview and subtle live-price pulse, plus gentle floating accents on the Home and startup screens.

🎓 Learn & Earn Reward Reliability

Persist learning points across launches and award lesson, quest, daily challenge, trading challenge, and achievement points to the same balance without allowing completed lessons to be rewarded again.

Corrected reward claiming and point-to-WLC exchange so currencies reach the player wallets, exchanges deduct points once, and leftover points are preserved. Premium access and WLC totals now reflect the wallet balance.

Added a web-safe exchange confirmation, reliable event timing and reward boosts, plus auto-credited daily trade challenge rewards. Refreshed Learn & Earn and Events & Challenges with a theme-aware tycoon progression layout.

📊 Redesigned the Assets overview with responsive portfolio analysis tabs for holdings distribution, cost-basis performance, and recorded trade history. Removed synthetic price/performance data and stale screen-level finance saves.

👤 Refreshed the player profile with live portfolio and cash values, recent trade activity, and an editable, persisted display name.

📰 Connected market headlines to shared, persistent simulated prices. News now targets tradable in-game assets, applies its percentage impact once, survives live-price refreshes, and shows whether the market reaction has been applied.

[v1.8.0] - 2026-12-14
🎉 Settings & Personalization

🌙 App-wide dark mode with settings colors that update immediately and persist across launches.

🌐 English, Spanish, and French translations for the app interface and navigation.

🎵 Added original ambient background music and a soft UI click sound, both controlled by the audio settings.

💾 Fixed settings initialization so saved preferences load at startup; added a confirmed Reset Settings action.

📱 Updated the app version to 1.8.0 and incremented iOS/Android build numbers.

[v1.7.3] - 2026-06-04
🐛 Bug Fixes – Learn & Earn Exchange System
This patch resolves a critical bug where the Exchange Points → WLC button appeared to work (UI changed, "Processing…" showed) but no actual data was updated — points were never deducted and WLC was never reliably credited.

🔍 Root Cause
The exchange flow involved two completely disconnected stores:

Store	Responsibility	Bug
usePlayerFinances	WLC balance	✅ Called, but unreliable alone
useLearningStore	Points balance	❌ Never called — points never deducted
redeemPointsForWLC() (finance hook) only knows how to credit WLC. It had zero knowledge of useLearningStore and never touched totalPoints. After exchange: WLC may go up, but totalPoints stayed the same, the exchange banner stayed visible, and the Points stat never changed.

✅ Fixes Applied
LearnAndEarnScreen.tsx

Fixed handleRedeemWLC — now calls exchangePointsForWLC() (from Learningstore.ts) before crediting WLC. This properly deducts points from the Zustand store AND persists the new value to AsyncStorage so points don't restore on app restart.

Added rollback safety — if the WLC credit step (redeemPointsForWLC) fails or throws, the original points are restored via useLearningStore.getState().setTotalPoints(livePts) so the player never loses points without receiving WLC.

Fixed Stats Bar Points display — was showing rewards.totalPoints from useRewardsSystem (a different, unrelated counter). Now subscribes directly to useLearningStore((s) => s.totalPoints) — the single authoritative source that updates instantly after exchange.

Fixed WLC Exchange Banner threshold — banner condition and all displayed values now use liveTotalPoints from useLearningStore instead of stale React state, so the banner disappears immediately after a successful exchange.

Fixed stale selectedQuest in handleLessonComplete — added selectedQuestRef (useRef) so the async completion handler never reads a null/stale quest reference after the modal close triggers a re-render. Both state and ref are now set together in handleLessonPress.

Fixed modal close order — setShowLessonModal(false) now fires before await completeLesson(...) so the quest ref is still valid when the async call resolves.

Added division-by-zero guard on overall completion progress bar (quests.length > 0 check).

Added exchangePointsForWLC to import from @/src/hooks/Learningstore.

Exchange flow (after fix):

text
User taps Exchange
  → exchangePointsForWLC(livePts)   ← deducts points + saves to AsyncStorage
  → redeemPointsForWLC(livePts)     ← credits WLC into finance store
  → if WLC credit fails → rollback points (setTotalPoints(livePts))
🔧 Technical Notes
exchangePointsForWLC in Learningstore.ts already existed and handled everything correctly — it was simply never being called from the screen.

POINTS_TO_WLC_RATE = 75 (defined in Learningstore.ts) — leftover points after exchange are preserved using livePts % POINTS_TO_WLC_RATE.

No changes to Learningstore.ts, usePlayerFinances.ts, or any hook files — fix is isolated to the screen component.

[v1.7.2] - 2025-10-06
🛠️ Last-minute UI Fixes (Tab Bar & Market)
Tab bar reverted to a standard, in-flow bottom bar (no floating rounded container).

Uses SafeAreaView for bottom safe-area on mobile.

Removed absolute positioning and extra inset padding on mobile.

Desktop layout centered with max-width and full-width fallbacks so there is no left gap.

Tab items now flex evenly (flex: 1) so icons/labels distribute across the bar on desktop.

Removed unsupported "gap" usage and replaced with padding/margin for consistent spacing.

Market / Coin list layout fixes:

Converted fixed column widths to responsive flex columns (name: flex 3, others: flex 1).

coinCardWide now uses justifyContent: 'space-between' so columns spread evenly.

Removed left‑anchored fixed-width behavior — coins and tokens center/distribute correctly on desktop, tablet, and mobile.

Misc:

Tab icon container spacing and min sizes adjusted for desktop/tablet/mobile consistency.

Minor shadow and border tweaks to ensure a clean, full-width appearance on all platforms.

Notes:

Reload the app after applying changes. If SafeAreaView is used and you don't have react-native-safe-area-context installed, run:

yarn add react-native-safe-area-context

or npm i react-native-safe-area-context

If anything still looks off on a specific desktop width or device, send the window width or a screenshot and I will refine.

[v1.7.1] - 2025-06-28
🎯 Enhanced Learn & Earn Rewards System
This update transforms the learning system into a real Binance-style Learn & Earn experience that makes players feel smart and rewarded for their educational progress!

✨ New Reward Features
💰 Comprehensive Rewards System

Real point-to-currency conversion (1 point = 15 coins, 75 points = 1 WLC)

Automatic reward calculations based on lesson difficulty and time investment

Streak multiplier system: 3+ days (1.5x), 7+ days (2.0x), 14+ days (2.5x), 30+ days (3.0x)

Daily bonus system with increasing rewards for consecutive logins

Quiz score bonuses: 80%+ score gets 1.4x, 90%+ gets 1.8x, 95%+ gets 2.0x multiplier

🎮 Interactive Rewards Center

Beautiful rewards modal with claim functionality

Real-time tracking of unclaimed points, coins, and WLC tokens

Detailed transaction history showing all earnings

Player level progression based on total points earned

Lifetime statistics and achievement integration

⚡ Trading Power System

New premium currency that unlocks special features

Earned through learning and converted from WLC tokens

Can be spent on reduced trading fees, premium market data, and exclusive features

Visible trading power balance in rewards center

🔓 Premium Features

Unlock advanced charts with 5 WLC

Access exclusive content with 10 WLC

Enable portfolio analytics with 25 WLC

Get trading signals with 50 WLC

Receive priority support with 100 WLC

🎨 UI/UX Improvements
🔔 Real-time Feedback

Success banners showing points earned after lesson completion

Notification dots on rewards button when rewards are available

Visual streak bonus indicators throughout the interface

Immediate point display in lesson items with current multipliers

📱 Enhanced Mobile Experience

Responsive rewards modal optimized for all screen sizes

Touch-friendly claim buttons and progress indicators

Smooth animations and micro-interactions

Consistent visual hierarchy and spacing

🧠 Gamification Psychology
🏆 Achievement Integration

Rewards system connects with existing achievement system

Points contribute to player level and unlock new content

Visual progress tracking encourages continued learning

Social proof through leaderboard-style statistics

💡 Learning Motivation

Clear value proposition: time invested = tangible rewards

Immediate gratification through instant point awards

Long-term engagement through streak bonuses and WLC earning

Transparent exchange rates build trust and understanding

🔧 Technical Enhancements
💾 Robust Data Management

Comprehensive AsyncStorage integration for reward persistence

Transaction logging for audit trail and user transparency

Error handling and fallback mechanisms

Optimized performance for real-time calculations

🔄 System Integration

Seamless connection with existing finance and achievement systems

Automatic balance updates when rewards are claimed

Cross-system data synchronization and consistency

Modular architecture for easy future enhancements

This update makes learning feel like a real investment in your trading education, with tangible rewards that enhance your gameplay experience!

[v1.7.0] - 2025-06-28
🎉 Major Release - Complete Gamification System
This is the biggest update yet! Wallnance Tycoon now features a complete gamification system with events, achievements, and enhanced learning.

✨ New Features
🏆 Achievement System

25+ achievements across 5 categories (Trading, Learning, Portfolio, Social, Milestone)

Rarity system: Common, Rare, Epic, Legendary

Smart progress tracking with automatic unlock detection

Reward system: Points, coins, badges, and special unlocks

Beautiful animated notifications for new achievements

🎯 Events & Challenges System

Dynamic market events: Crypto Winter, Meme Mania, Learning Week

Real-time event effects: Price multipliers, fee discounts, bonus rewards

Daily challenges: Trade volume, profit targets, lesson completion

Event calendar with active, upcoming, and completed events

Events tab for tracking all activities

📚 Enhanced Learning System

Learning quests with multi-lesson courses

Interactive lesson modal with different content types

Progress tracking for courses and individual lessons

Daily challenges integrated with learning goals

Skill-based rewards and achievement integration

👤 Comprehensive Profile System

Player statistics: Trading performance, learning progress

Level & XP system based on points earned

Achievement gallery with visual showcase

Badge collection for major accomplishments

Detailed trading and learning statistics

📅 Events Tab

Live event tracking with countdown timers

Challenge progress monitoring

Event history and rewards earned

Beautiful card-based UI for events and challenges

🎨 UI/UX Improvements
Responsive Design: Optimized for all screen sizes (small phones to tablets)

Animations: Smooth transitions and micro-interactions

Color System: Consistent rarity-based color coding

Progress Indicators: Visual progress bars throughout the app

Tab Navigation: Better organization of features

🧠 Game Mechanics
Event Multipliers: Market events affect coin prices in real-time

Trading Discounts: Fee reductions during special events

Achievement Rewards: Points, coins, and unlocks for completing goals

Daily Challenges: Fresh objectives every day

Learning Streaks: Consecutive day bonuses

Player Progression: XP-based leveling system

🔧 Technical Enhancements
State Management: Enhanced Zustand integration

Data Persistence: Comprehensive AsyncStorage usage

Real-time Updates: Event status and challenge progress

Error Handling: Robust error management throughout

Performance: Optimized rendering and data loading

🎮 Gameplay Features
Smart Notifications: Achievement unlocks with beautiful animations

Interactive Lessons: Different lesson types (text, interactive, simulation)

Challenge Tracking: Real-time progress on daily objectives

Event Effects: Market events actually impact gameplay

Reward System: Multiple reward types for different achievements

🐛 Bug Fixes
Fixed API error handling for stock data

Improved CoinGecko API integration with fallbacks

Enhanced error messages and user feedback

Fixed responsive layout issues on small screens

🔄 Breaking Changes
Added new tabs to navigation (Events, Profile)

Enhanced data structure for player statistics

New achievement and event storage systems

📱 Mobile Optimizations
Better touch targets for small screens

Optimized text sizes and spacing

Improved modal and popup layouts

Enhanced scrolling performance

[v1.6.0] - 2025-06-24
🎉 Added
Brand new Learn & Earn screen replacing the old competitor system.

Three learning modes: Trading, Investing, and Tokenomics.

Fun and interactive real-time lesson modals for each topic.

Honorary tribute to Satoshi Nakamoto under "CRYPTO" section with custom content.

Tabs and layout styled with better responsiveness across all devices.

Buy modal now shows all relevant info: price, balance, owned quantity, and enforces $1 minimum.

🎨 Improved
Fully reworked UI for the learning screen (formerly competitor screen).

Tab layout inspired by popular exchanges for a cleaner feel.

Modal width and padding optimized for small and large screens.

❌ Removed
Entire Competitor Market screen and related data/cards.

Trading pair logic from previous versions to make way for a more unique system.

✨ Highlights
New dynamic Dashboard/Overview page (Binance-style)

Performance badges and P&L tracking (daily + 30 days)

Asset pie chart for portfolio breakdown

Animated Buy/Sell modals for smoother UX

Improved mobile responsiveness (modals, cards, buttons)

Reworked WLC whitepaper with swipable modal slides

Full market snapshot now powered by real-time API

Cleaned up README.md to reflect game-style UI and vibe

🐛 Fixes
Fixed decimal overflow (3156.800000000001 ➝ 3156.80)

Fixed market card alignment issues

Addressed modal and button scaling on iPhone and smaller devices

[1.5.0] - 2025-06-23
✨ Added
AI Difficulty setting now works and saves properly.

Username display and edit modal integrated (uses existing companyName hook).

Clean new UI for username editing — borderless input, user icon, and modern modal style.

Owner and logo display in Competitor Market for more realism.

🔧 Changed
Rewrote "How to Play" modal content to reflect individual player experience (not company-based).

Refactored input modals for compact, centered layouts with proper padding.

Updated Competitor Market UI: added price formatting, emoji logo support, and owner labels.

❌ Removed
"Market Speed" and "Coin Volatility" settings (conflicted with real API logic).

"Emoji Mode" setting (no longer relevant).

"Company Name" concept — fully transitioned to individual user mode.

🐛 Fixed
Layout spacing issues in settings and modal screens.

Full-screen modal rendering now scales better on various devices.

[1.4.0] - 2025-06-16
🚀 Added
"Symbol" column with proper ticker formatting (e.g., $BRC, $NYC)

New tab for "Stocks" to separate company shares

Token filtering by category: Meme, Stable, Utility, Meta, Layer1

🎨 Improved
Fully redesigned Dashboard UI/UX layout

Competitor Market UI restructured and aligned

Trading pair layout with responsive flex-based columns

🐛 Fixed
Ticker display bug where $ showed without symbols

Firefox rendering issue with JSX rehydration

Data not aligning under headers properly

🧹 Cleaned
Removed legacy ID fallback logic from CoinCard

Tidied up redundant ticker fallbacks and conditionals

[v1.4.1] - 2025-06-21
Changed
Removed SparkLine chart display from market view for cleaner UI and layout testing.

[1.3.0] - 2025-06-16
Changed
Refactored entire project structure under src/

Added alias paths for cleaner imports

Grouped components, hooks, and assets by domain

🛠️ Next version will focus on:

Advanced trading features and market analysis tools

Social features and leaderboards

Enhanced monetization and premium features

Real-world integration possibilities
