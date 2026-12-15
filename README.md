![Wallnance Tycoon Banner](https://github.com/user-attachments/assets/9a7cda6a-1c5a-4377-bdc1-d9951c85d524)

# Wallnance Tycoon

Wallnance Tycoon is a cozy, single-player financial-literacy and market simulation game built with Expo and React Native. Explore a garden-inspired market, trade fictional assets, grow a portfolio, complete lessons and challenges, and follow the market with help from Mochi and a cast of pixel-art investors.

> **Simulation only:** Wallnance Tycoon does not execute real trades or provide investment advice. Some coin prices use external market references; other assets and all player trades are simulated. No real money or cryptocurrency is required.

## Features

- **Market and portfolio:** Browse fictional coins and company stocks, view price charts and saved history, trade with in-game cash, and review portfolio performance and trade activity.
- **Market data:** A selection of coin prices can use CoinGecko market references. Other assets use the local market simulation, which continues if the data service is unavailable. Market listings identify reference data and simulated movement.
- **NPC investor activity:** Six pixel-art investor characters place simulated orders in response to coin trends. One recent order appears in the Market activity card and can slightly affect simulated coin prices; NPCs never use the player's funds. Orders occur on a real-time interval.
- **Learning and progression:** Six learning quests with 21 lessons, daily challenges, points, in-game cash rewards, achievements, and a points-to-WLC exchange.
- **Events:** Live and upcoming market events, daily challenges, and a December-only Winter Festival with snowfall, a soft four-track holiday music rotation, ornament challenges, and a one-time gift.
- **Player profiles:** Create up to five independent local towns, each with its own wallet, portfolio, learning progress, settings, WLC, cosmetics, and avatar. Existing save data migrates into the active legacy profile.
- **Mochi's Cozy Shop:** Spend earned WLC on permanent cosmetics, including two original seasonal avatars, a profile frame, and cozy color themes. Purchases are confirmed and saved locally. No real-money purchases or randomized boxes.
- **Mochi's tutorial:** A replayable animated pixel-cat walkthrough with dialogue and voice sounds controlled by the Sound Effects setting.
- **Languages:** English, Spanish, French, and Myanmar Unicode (Burmese). Burmese translations cover core screens and learning content; untranslated text falls back to English.
- **Settings:** Music and sound controls, notifications, haptic feedback, dark mode, language selection, and other gameplay preferences.

## Currencies

- **Cash** is the main in-game currency used for simulated trades.
- **Learning points** are earned through lessons and challenges.
- **WLC (Wallnance Coin)** is an in-game wallet balance. Players can exchange learning points for WLC and spend it on cosmetic shop items. It has no real-world value and is not purchasable with real money.

## Time and saves

The app uses the device's local calendar for daily challenge and daily/monthly reset dates. Events and market/NPC activity use real elapsed time. Player profiles, settings, market state, and game progress are saved locally on the device/browser using AsyncStorage; there is no server-backed multiplayer or cross-device save system.

## Getting started

### Requirements

- Node.js and npm
- Expo SDK 53-compatible development environment

### Install and run

```bash
git clone https://github.com/kgaung/WallnanceTycoon.git
cd WallnanceTycoon
npm install
npm run dev
```

To restart Expo with a clean Metro cache:

```bash
npm run dev:clean
```

## Build and checks

```bash
npm run build:web  # Export the web app to dist/
npm run lint       # Run Expo lint
```

For a local web preview after building, run `npm run preview`.

## Project structure

```text
app/                  Expo Router screens and navigation
src/components/       Shared UI, charts, learning, market, and tutorial components
src/hooks/            Market, finance, learning, settings, and progression logic
src/constants/        Theme, layout, and seasonal constants
src/assets/           Audio and image assets
utils/                Persistence and shared utilities
```

## Current scope and future ideas

The game is currently a local single-player simulation. Competitor AI difficulty is marked **Coming Soon** and does not affect gameplay. Potential future work includes a WLC spending loop, richer investor behavior, weekly market reports, and optional social features; these are not currently available.

## Contributing

Ideas and contributions for lessons, market events, accessibility, localization, and UI improvements are welcome. Please describe the change and its gameplay impact when opening an issue or pull request.

---

**Start Poor. Stay Smart. Get Rich.**
