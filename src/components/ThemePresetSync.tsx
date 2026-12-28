'use client';

/**
 * Keeps the style preset and color palette compatible.
 *
 * Original palettes belong to the default/terminal styles, while the orrery
 * style ships with its own ink/brass palettes. When the style changes, this
 * small bridge moves the color theme to the matching family so the user never
 * lands on an unreadable combination.
 */

import { useEffect } from 'react';
import { useSettings, useStylePreset } from '@/hooks';
import {
  DEFAULT_COLOR_THEME,
  DEFAULT_ORRERY_COLOR_THEME,
  getColorThemesForPreset,
  type ColorThemeId,
} from '@/config/color-themes';

export function ThemePresetSync() {
  const { preset } = useStylePreset();
  const { colorTheme, setColorTheme, hydrated } = useSettings();

  useEffect(() => {
    if (!hydrated) return;
    const allowed = getColorThemesForPreset(preset.id);
    if (allowed.some((theme) => theme.id === colorTheme)) return;
    const fallback: ColorThemeId =
      preset.id === 'orrery'
        ? DEFAULT_ORRERY_COLOR_THEME
        : DEFAULT_COLOR_THEME;
    setColorTheme(fallback);
  }, [preset.id, colorTheme, hydrated, setColorTheme]);

  return null;
}
