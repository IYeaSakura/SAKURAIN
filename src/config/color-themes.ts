/**
 * Color theme registry.
 *
 * Each theme provides a complete palette for both light and dark modes.
 * The SettingsContext maps these values onto CSS custom properties at runtime,
 * so users can switch themes without rebuilding the site.
 *
 * 站点只有两套配色，分别对应两套风格：
 *   default  → tech-blue（深海樱花）
 *   terminal → terminal-green（终端磷光绿）
 */

export type ColorThemeId = 'tech-blue' | 'terminal-green';

import type { StylePresetId } from './style-presets';

export interface ColorTheme {
  id: ColorThemeId;
  name: string;
  description: string;
  preview: string;
  light: ThemeColorTokens;
  dark: ThemeColorTokens;
}

export interface ThemeColorTokens {
  '--bg-primary': string;
  '--bg-secondary': string;
  '--bg-tertiary': string;
  '--bg-card': string;
  '--accent-primary': string;
  '--accent-secondary': string;
  '--accent-tertiary': string;
  '--accent-glow': string;
  '--text-primary': string;
  '--text-secondary': string;
  '--text-muted': string;
  '--border-subtle': string;
  '--border-glow': string;
  '--success': string;
  '--warning': string;
  '--error': string;
}

import palette from './color-themes.json';

export const DEFAULT_COLOR_THEME: ColorThemeId = palette.default as ColorThemeId;

export const COLOR_THEMES: ColorTheme[] = palette.themes as ColorTheme[];

export const COLOR_THEME_IDS: ColorThemeId[] = COLOR_THEMES.map(
  (theme) => theme.id
);

/** 每个风格只配一套配色。 */
const PRESET_COLOR_THEME: Record<StylePresetId, ColorThemeId> = {
  default: 'tech-blue',
  terminal: 'terminal-green',
};

export function getColorThemesForPreset(
  presetId: StylePresetId | string
): ColorTheme[] {
  const wanted = PRESET_COLOR_THEME[presetId as StylePresetId] ?? DEFAULT_COLOR_THEME;
  return COLOR_THEMES.filter((theme) => theme.id === wanted);
}

/** 风格对应的默认配色；未识别的风格回落到深海。 */
export function getColorThemeForPreset(
  presetId: StylePresetId | string
): ColorThemeId {
  return PRESET_COLOR_THEME[presetId as StylePresetId] ?? DEFAULT_COLOR_THEME;
}

export function findColorTheme(id: ColorThemeId | string | null): ColorTheme {
  return (
    COLOR_THEMES.find((t) => t.id === id) ??
    COLOR_THEMES.find((t) => t.id === DEFAULT_COLOR_THEME)!
  );
}
