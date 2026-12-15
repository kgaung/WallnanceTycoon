import LegalDocumentScreen, { type LegalSection } from '@/src/components/legal/LegalDocumentScreen';

const sections: LegalSection[] = [
  { title: 'Welcome to the tiny trading desk', body: 'By using Wallnance Tycoon, you agree to these friendly ground rules. If they do not work for you, please stop using the game—Mochi will understand, after one dramatic sigh.' },
  { title: 'It is a simulation, not a financial service', body: 'All player trades, portfolios, rewards, events, and WLC are part of a fictional game. WLC has no cash value, cannot be withdrawn or transferred, and is not cryptocurrency. Some displayed market references may come from CoinGecko; other values are simulated. Nothing here is investment, tax, or financial advice. Do not make real financial decisions based on this game.' },
  { title: 'Your saves and your device', body: 'Game progress is stored locally on your device/browser. You are responsible for keeping access to that device/browser profile. Clearing app or browser data may remove your town and progress. The game currently does not provide cloud backup or account recovery.' },
  { title: 'Playing nicely', body: 'Please use the game lawfully and do not try to disrupt it, bypass safeguards, or tamper with other people’s devices or data. Be kind to the little simulated investors; they are doing their best with imaginary money.' },
  { title: 'Availability and changes', body: 'Features, simulated market behavior, and external market-data availability can change. We may update or remove game features, and a data provider may be unavailable. Local progress can be lost through device failure, browser cleanup, or uninstalling; keep that in mind before resetting or removing the app.' },
  { title: 'No promises of perfect uptime', body: 'The game is provided as-is, for entertainment and learning. To the extent allowed by applicable law, the project maintainer is not responsible for losses caused by reliance on simulated values, interruptions, or lost local saves. Nothing here removes rights that local law does not allow us to waive.' },
  { title: 'Questions or updates', body: 'These terms may be revised as the game grows. Check this page for the current version. For questions or corrections, use the project page linked below.' },
];

export default function TermsOfServiceScreen() {
  return <LegalDocumentScreen kind="terms" title="Terms of Service" subtitle="A few ground rules for our cozy market." sections={sections} />;
}
