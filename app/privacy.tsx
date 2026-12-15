import LegalDocumentScreen, { type LegalSection } from '@/src/components/legal/LegalDocumentScreen';

const sections: LegalSection[] = [
  { title: 'The short version', body: 'Wallnance Tycoon is a local, single-player simulation. Your player names, profiles, settings, wallet, portfolio, lessons, rewards, and cosmetics are saved on your device or in this browser. There is no game account, cloud save, or multiplayer service in the current version.' },
  { title: 'What leaves your device?', body: 'When market data is available, the app requests public coin-market prices from CoinGecko. That request contains the market-data query, not your player name, profile, wallet, or portfolio. As with normal internet requests, the provider and network may receive technical connection information such as your IP address; see CoinGecko’s own privacy information for its practices. If the request fails, the game falls back to simulated prices.' },
  { title: 'What we do not ask for', body: 'The game does not ask for your real name, email address, precise location, bank details, wallet keys, or real crypto account. Please do not put private information in a player name—the tiny town sign is visible to whoever uses this device/browser.' },
  { title: 'Storage, access, and deletion', body: 'Local saves are available to people who can access your device or browser profile. The game does not currently encrypt these saves itself. Use your device lock, and clear the app/browser data to remove local saves. There is no in-game cloud account or profile deletion service at this time; uninstalling or clearing browser storage may remove progress.' },
  { title: 'Children and guardians', body: 'This is a general-audience game, not a tool for collecting children’s personal information. If you believe personal information was sent to us accidentally, please contact the project maintainer through the project page below.' },
  { title: 'Changes', body: 'If the game later adds accounts, analytics, ads, cloud saves, or other data sharing, this notice should be updated before those features are released. No surprise data goblins, please.' },
];

export default function PrivacyPolicyScreen() {
  return <LegalDocumentScreen kind="privacy" title="Privacy Policy" subtitle="Your data stays in your little corner of the garden." sections={sections} />;
}
