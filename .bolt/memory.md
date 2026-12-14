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
- Current UI centers on market, portfolio, and news surfaces; no explicit visual system (colors/typography) established yet.

## Decisions, constraints & rationale

- Framework: Expo (React Native, web build supported — verified via web build success).
- Persistence layer: game saves go through `saveGameData` using a **storage key + data** signature; balance and holdings are the saved state (kept in secure/local storage). Older one-argument calls were migrated.
- News generation via `generateNews` requires a second argument (callers updated accordingly).
- Dead/unused code is removed rather than kept.
- **Toolchain fix:** startup crash `TypeError: can't access property "getFileName", callerCallsite() is undefined` was caused by `callsites@2` (transitive dep of React Native tooling) breaking on modern Node. Fixed by forcing `callsites` to v3 via `overrides` in `package.json` (npm ignores overrides in `.npmrc`). Prefer replacing outdated transitive chains with modern equivalents when pinning isn't enough. Dev server starts cleanly; web build passes with zero type errors.
- If the crash resurfaces in Bolt's terminal, a dev server restart may be needed from the user side.

## Open questions & assumptions

- Exact storage mechanism (secure vs. local) not yet confirmed.
- Gameplay mechanics may need tightening (suggested next step, not yet requested).
- Trade modal polish is a candidate future improvement.