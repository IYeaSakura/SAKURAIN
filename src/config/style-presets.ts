/**
 * Style preset registry.
 *
 * 站点只有两套风格：默认的深海主题，以及终端主题。配色与风格一一对应
 * （default → tech-blue，terminal → terminal-green），切风格时由
 * ThemePresetSync 同步配色，用户不需要分别选两次。
 */

export type StylePresetId = 'default' | 'terminal';

export interface StylePreset {
  id: StylePresetId;
  name: string;
  shortName: string;
  description: string;
  icon: 'layout' | 'terminal';
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'default',
    name: 'Aurora Depths',
    shortName: 'AUR',
    description:
      'The deep-sea look: aurora light, frosted edges and serif article titles.',
    icon: 'layout',
  },
  {
    id: 'terminal',
    name: 'Terminal IDE',
    shortName: 'TER',
    description: 'A monochrome developer console with phosphor accents.',
    icon: 'terminal',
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
