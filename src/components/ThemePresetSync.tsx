'use client';

/**
 * 让风格与配色保持一致。
 *
 * 站点只有两套风格，各自绑定一套配色（default → tech-blue，
 * terminal → terminal-green）。用户切风格时，这里把配色一起换掉；
 * 反过来说，配色不能单独选，所以设置页只呈现风格选择。
 */

import { useEffect } from 'react';
import { useSettings, useStylePreset } from '@/hooks';
import { getColorThemeForPreset } from '@/config/color-themes';

export function ThemePresetSync() {
  const { preset } = useStylePreset();
  const { colorTheme, setColorTheme, hydrated } = useSettings();

  useEffect(() => {
    if (!hydrated) return;
    const wanted = getColorThemeForPreset(preset.id);
    if (colorTheme === wanted) return;
    setColorTheme(wanted);
  }, [preset.id, colorTheme, hydrated, setColorTheme]);

  return null;
}
