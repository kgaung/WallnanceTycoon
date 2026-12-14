/**
 * App color system with pastel palette for Wallnance Tycoon
 */

export const Colors = {
  // Primary color - soft lavender
  primary: {
    50: '#f5f3ff',
    100: '#ede9fe',
    200: '#ddd6fe',
    300: '#c4b5fd',
    400: '#a78bfa',
    500: '#8b5cf6',
    600: '#7c3aed',
    700: '#6d28d9',
    800: '#5b21b6',
    900: '#4c1d95',
  },
  
  // Secondary color - baby blue
  secondary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  
  // Accent color - peach
  accent: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
  },
  
  // Success color - soft green
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  
  // Warning color - soft yellow
  warning: {
    50: '#fefce8',
    100: '#fef9c3',
    200: '#fef08a',
    300: '#fde047',
    400: '#facc15',
    500: '#eab308',
    600: '#ca8a04',
    700: '#a16207',
    800: '#854d0e',
    900: '#713f12',
  },
  
  // Error color - soft red
  error: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  
  // Neutral color - grays
  neutral: {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },
  
  // Buttons
  buttons: {
    start: '#facc15', // soft yellow
    howToPlay: '#93c5fd', // pastel blue
  },
  
  // Special colors
  background: '#f5f3ff', // light lavender
  card: '#ffffff',
  text: '#262626',
  border: '#ddd6fe',
  notification: '#ef4444',
};

type ColorScale = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900, string>;

const invertScale = (scale: ColorScale): ColorScale => ({
  50: scale[900],
  100: scale[800],
  200: scale[700],
  300: scale[600],
  400: scale[500],
  500: scale[400],
  600: scale[300],
  700: scale[200],
  800: scale[100],
  900: scale[50],
});

export function getThemeColors(darkMode: boolean) {
  if (!darkMode) return Colors;

  const primary = invertScale(Colors.primary);
  return {
    ...Colors,
    primary,
    secondary: invertScale(Colors.secondary),
    accent: invertScale(Colors.accent),
    success: invertScale(Colors.success),
    warning: invertScale(Colors.warning),
    error: invertScale(Colors.error),
    neutral: invertScale(Colors.neutral),
    buttons: {
      start: Colors.buttons.start,
      howToPlay: primary[300],
    },
    background: '#17151f',
    card: '#24212e',
    text: '#f5f3ff',
    border: '#443a5c',
    notification: Colors.notification,
  };
}

export default Colors;