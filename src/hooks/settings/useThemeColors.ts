import { useMemo } from 'react';
import { getThemeColors } from '@/src/constants/Colors';
import { useSettings } from '@/src/hooks/settings/useSettings';

type ThemeColors = ReturnType<typeof getThemeColors>;

export function useThemeColors() {
  const { settings } = useSettings();
  return useMemo(
    () => getThemeColors(settings.darkMode, settings.gameTheme),
    [settings.darkMode, settings.gameTheme]
  );
}

export function useThemeStyles<T>(createStyles: (colors: ThemeColors) => T) {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors, createStyles]);
  return { colors, styles };
}
