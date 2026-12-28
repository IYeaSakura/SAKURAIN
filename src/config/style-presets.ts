/**
 * Style preset registry.
 *
 * Each preset defines a complete visual personality for the site:
 * colors, fonts, radius, and optional layout shell. The default preset
 * preserves the existing light/dark theme system. The terminal preset
 * switches the entire UI into an IDE/editor aesthetic.
 */

export type StylePresetId =
  | 'default'
  | 'star-harbor'
  | 'dusk-blossom'
  | 'terminal'
  | 'orrery';

export interface StylePreset {
  id: StylePresetId;
  name: string;
  shortName: string;
  description: string;
  icon: 'layout' | 'terminal' | 'compass' | 'sparkles' | 'telescope' | 'sunset';
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'default',
    name: 'Aurora Depths',
    shortName: 'AUR',
    description: 'The deep-sea look, refined with aurora light, frosted edges and serif article titles.',
    icon: 'layout',
  },
  {
    id: 'star-harbor',
    name: 'Star Harbor',
    shortName: 'STR',
    description: 'Aurora Depths with a starfield, a graduated orbital ring and celestial coordinates.',
    icon: 'telescope',
  },
  {
    id: 'dusk-blossom',
    name: 'Dusk Blossom',
    shortName: 'DSK',
    description: 'A warm plum night, rose glow and peach accents over the same deep-sea layout.',
    icon: 'sunset',
  },
  {
    id: 'terminal',
    name: 'Terminal IDE',
    shortName: 'TER',
    description: 'A monochrome developer console with phosphor accents.',
    icon: 'terminal',
  },
  {
    id: 'orrery',
    name: 'Stellar Orrery',
    shortName: 'ORR',
    description: 'A lacquered star dial in ink, brass and vermilion.',
    icon: 'compass',
  },
];

export const DEFAULT_STYLE_PRESET: StylePresetId = 'default';

export const STYLE_PRESET_STORAGE_KEY = 'sakurain-style-preset';

export const STYLE_PRESET_IDS: StylePresetId[] = STYLE_PRESETS.map(
  (preset) => preset.id
);

export function isStylePresetId(value: unknown): value is StylePresetId {
  return (
    typeof value === 'string' &&
    STYLE_PRESET_IDS.includes(value as StylePresetId)
  );
}
