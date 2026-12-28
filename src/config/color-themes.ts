/**
 * Color theme registry.
 *
 * Each theme provides a complete palette for both light and dark modes.
 * The SettingsContext maps these values onto CSS custom properties at runtime,
 * so users can switch themes without rebuilding the site.
 */

export type ColorThemeId =
  | 'tech-blue'
  | 'brutalist'
  | 'terminal-green'
  | 'cyber-neon'
  | 'pixel-purple'
  | 'amber-retro'
  | 'orrery-gold'
  | 'orrery-moon'
  | 'orrery-sakura';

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

export const ORRERY_COLOR_THEME_IDS: ColorThemeId[] = [
  'orrery-gold',
  'orrery-moon',
  'orrery-sakura',
];

export const DEFAULT_ORRERY_COLOR_THEME: ColorThemeId = 'orrery-gold';

export function isOrreryColorTheme(id: string): boolean {
  return ORRERY_COLOR_THEME_IDS.includes(id as ColorThemeId);
}

export function getColorThemesForPreset(
  presetId: StylePresetId | string
): ColorTheme[] {
  const orrery = presetId === 'orrery';
  return COLOR_THEMES.filter((theme) =>
    orrery
      ? isOrreryColorTheme(theme.id)
      : !isOrreryColorTheme(theme.id)
  );
}

export function findColorTheme(id: ColorThemeId | string | null): ColorTheme {
  return (
    COLOR_THEMES.find((t) => t.id === id) ??
    COLOR_THEMES.find((t) => t.id === DEFAULT_COLOR_THEME)!
  );
}
