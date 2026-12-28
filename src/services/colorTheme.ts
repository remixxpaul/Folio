export type ColorThemeId = 'ember' | 'savanna' | 'indigo' | 'ochre' | 'plum';

export interface ColorThemeOption {
  id: ColorThemeId;
  name: string;
  tagline: string;
  primary: string;
  glow: string;
  soft: string;
  darkSoft: string;
}

export const COLOR_THEME_STORAGE_KEY = 'folio-color-theme';

export const COLOR_THEME_OPTIONS: ColorThemeOption[] = [
  {
    id: 'ember',
    name: 'Ember',
    tagline: 'Terracotta & flame',
    primary: '#B43B1A',
    glow: '#F97316',
    soft: '#FEF0E7',
    darkSoft: '#2A1B14',
  },
  {
    id: 'savanna',
    name: 'Savanna',
    tagline: 'Emerald & sage',
    primary: '#1D6B48',
    glow: '#10B981',
    soft: '#E7F6EE',
    darkSoft: '#12261C',
  },
  {
    id: 'indigo',
    name: 'Indigo',
    tagline: 'Cobalt & iris',
    primary: '#3730A3',
    glow: '#6366F1',
    soft: '#EEF0FF',
    darkSoft: '#1A1C33',
  },
  {
    id: 'ochre',
    name: 'Ochre',
    tagline: 'Amber & bronze',
    primary: '#9A5D0A',
    glow: '#EAB308',
    soft: '#FEF6E4',
    darkSoft: '#2B2010',
  },
  {
    id: 'plum',
    name: 'Plum',
    tagline: 'Berry & rose',
    primary: '#8B1E4F',
    glow: '#EC4899',
    soft: '#FDECF4',
    darkSoft: '#2D1521',
  },
];

const VALID_IDS = new Set<ColorThemeId>(COLOR_THEME_OPTIONS.map((t) => t.id));

export function loadColorTheme(): ColorThemeId {
  try {
    const raw = localStorage.getItem(COLOR_THEME_STORAGE_KEY) as ColorThemeId | null;
    if (raw && VALID_IDS.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'ember';
}

export function saveColorTheme(id: ColorThemeId): void {
  try {
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function applyColorTheme(id: ColorThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.accent = id;
}

export function getColorThemeOption(id: ColorThemeId): ColorThemeOption {
  return COLOR_THEME_OPTIONS.find((t) => t.id === id) ?? COLOR_THEME_OPTIONS[0];
}
