/**
 * Style preset registry.
 *
 * Each preset defines a complete visual personality for the site:
 * colors, fonts, radius, and optional layout shell. The default preset
 * preserves the existing light/dark theme system. The terminal preset
 * switches the entire UI into an IDE/editor aesthetic.
 */

export type StylePresetId = 'default' | 'terminal' | 'orrery';

export interface StylePreset {
  id: StylePresetId;
  name: string;
  shortName: string;
  description: string;
  icon: 'layout' | 'terminal' | 'compass';
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'default',
    name: 'Default',
    shortName: 'DFT',
    description: 'The current SAKURAIN visual style.',
    icon: 'layout',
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
