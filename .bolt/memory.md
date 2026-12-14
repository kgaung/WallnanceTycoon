# Project memory

## Product intent & audience

- **Wallnance Tycoon** — a trading/portfolio simulation game built with Expo (runs on web and native).
- Player trades assets, tracks a portfolio, and reacts to generated news events; game progress (balance + holdings) persists between sessions.
- Audience: casual players of tycoon/simulation trading games.

## Brand personality & voice

- Playful game-like tone in UI and copy (inferred from the "Tycoon" framing).
- Assistant/user-facing messages kept friendly and progress-oriented.

## Visual design & UX direction

- Market screen includes a trade modal for executing trades — flagged as a candidate for UX polish.
- Trading pairs table component was removed as dead code; current UI centers on market, portfolio, and news surfaces.
- No explicit visual system (colors/typography) established yet.

## Decisions, constraints & rationale

- Framework: Expo (React Native, web build supported — verified via web build success).
- Persistence layer: game saves go through `saveGameData` using a **storage key + data** signature; balance and holdings are the saved state. Older one-argument calls were migrated.
- News generation via `generateNews` requires a second argument (callers updated accordingly).
- Dead/unused code is removed rather than kept; a stale trading-pairs component referencing a nonexistent hook was deleted.
- Recent crash (`TypeError: callerCallsite() is undefined`) at startup was resolved; build is clean with zero type errors.

## Open questions & assumptions

- Assumption: persistence uses secure/local storage keyed by storage keys — exact storage mechanism not yet confirmed in memory.
- Gameplay mechanics may need tightening (suggested next step, not yet requested).
- Trade modal polish is a candidate future improvement.