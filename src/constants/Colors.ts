/** Warm, low-saturation colors shared by the game's screens and UI components. */

export const Colors = {
  // Toasted terracotta
  primary: {
    50: '#FBF3EC',
    100: '#F3E2D3',
    200: '#E8C8B0',
    300: '#D9A88A',
    400: '#C88765',
    500: '#B36D4D',
    600: '#98563B',
    700: '#784330',
    800: '#603629',
    900: '#48281F',
  },
  
  // Sage garden
  secondary: {
    50: '#F0F5ED',
    100: '#E0EBDD',
    200: '#C6D9C0',
    300: '#A8C19F',
    400: '#8BA982',
    500: '#718F69',
    600: '#587650',
    700: '#435E3D',
    800: '#354B32',
    900: '#293B27',
  },
  
  // Buttercream and honey
  accent: {
    50: '#FFF9E8',
    100: '#FFF0C4',
    200: '#F9DF96',
    300: '#EFC96B',
    400: '#DDB04D',
    500: '#C89738',
    600: '#A9792D',
    700: '#855D26',
    800: '#684922',
    900: '#50381D',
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
    start: '#EFC96B',
    howToPlay: '#A8C19F',
  },
  
  // Warm linen surfaces
  background: '#EFE8DA',
  card: '#F7F1E5',
  text: '#3B3229',
  textSecondary: '#716454',
  border: '#DED2BF',
  notification: '#C95F4A',
};

export type GameThemeId = 'cozy' | 'pine' | 'berry';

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

const LIGHT_THEME_OVERRIDES: Record<GameThemeId, Partial<typeof Colors>> = {
  cozy: {},
  pine: {
    primary: Colors.secondary,
    secondary: Colors.primary,
    background: '#EAF0E5',
    card: '#F5F7EF',
    text: '#30372E',
    textSecondary: '#63705E',
    border: '#D4DECC',
  },
  berry: {
    primary: {
      50: '#F8EFF2', 100: '#F0DDE3', 200: '#E4C3CE', 300: '#D6A4B5', 400: '#C5839A',
      500: '#AF687F', 600: '#925267', 700: '#754254', 800: '#5D3543', 900: '#472833',
    },
    secondary: Colors.secondary,
    background: '#F1E8E8',
    card: '#F8F1F0',
    text: '#3D3035',
    textSecondary: '#78656B',
    border: '#E1D0D1',
  },
};

export function getThemeColors(darkMode: boolean, theme: GameThemeId = 'cozy') {
  const lightColors = { ...Colors, ...LIGHT_THEME_OVERRIDES[theme] };
  if (!darkMode) return lightColors;

  const primary = invertScale(lightColors.primary);
  return {
    ...lightColors,
    primary,
    secondary: invertScale(lightColors.secondary),
    accent: invertScale(lightColors.accent),
    success: invertScale(lightColors.success),
    warning: invertScale(lightColors.warning),
    error: invertScale(lightColors.error),
    neutral: invertScale(lightColors.neutral),
    buttons: {
      start: lightColors.buttons.start,
      howToPlay: primary[300],
    },
    background: '#211F1B',
    card: '#2D2923',
    text: theme === 'berry' ? '#F5E9EC' : '#F6EFE3',
    textSecondary: theme === 'berry' ? '#CFBBC2' : '#C6BBAE',
    border: theme === 'berry' ? '#4A3B42' : '#494035',
    notification: lightColors.notification,
  };
}

export default Colors;
