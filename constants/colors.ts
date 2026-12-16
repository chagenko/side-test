/**
 * Warm Celestial palette, light + dark.
 *
 * `colors` is the LIVE palette: applyColorScheme() swaps its values and the root layout
 * remounts the tree, so every inline style (`colors.night` …) picks up the new scheme.
 * Never destructure colors at module level — read it at render time.
 *
 * Semantic roles stay the same in both schemes:
 *   night = primary text / strong buttons   linen = app background
 *   cloud = cards / inputs                  surface = raised sheets, pills
 * `brand` is fixed (always light) for share images and other surfaces that must not change.
 */
export interface Palette {
  night: string; dusk: string; fog: string; mist: string; cloud: string; linen: string; surface: string;
  sage: string; amber: string; twilight: string; mars: string;
  deepNight: string; ember: string; moonlight: string;
}

export const lightPalette: Readonly<Palette> = Object.freeze({
  night:    '#2D2A26',  // Primary text, headings, buttons
  dusk:     '#4A4540',  // Body text
  fog:      '#8A8278',  // Secondary text, captions (AA on linen)
  mist:     '#D4CEC6',  // Borders, dividers
  cloud:    '#F0EDE8',  // Cards, input backgrounds
  linen:    '#FAF8F5',  // App background
  surface:  '#FFFFFF',  // Sheets, pills
  sage:     '#7C8B7E',
  amber:    '#C4956A',
  twilight: '#8B7E9B',
  mars:     '#B05B5B',
  deepNight: '#1A1816',
  ember:     '#252220',
  moonlight: '#F5F2EE',
});

export const darkPalette: Readonly<Palette> = Object.freeze({
  night:    '#F3EEE7',
  dusk:     '#CEC6BB',
  fog:      '#9A9288',
  mist:     '#3B3632',
  cloud:    '#25221F',
  linen:    '#171513',
  surface:  '#2C2825',
  sage:     '#7C8B7E',
  amber:    '#CFA077',
  twilight: '#A396B3',
  mars:     '#CF7676',
  deepNight: '#1A1816',
  ember:     '#252220',
  moonlight: '#F5F2EE',
});

export const colors: Palette = { ...lightPalette };
export const brand: Readonly<Palette> = lightPalette;

export type ColorScheme = 'light' | 'dark';
let current: ColorScheme = 'light';

export function applyColorScheme(scheme: ColorScheme): void {
  if (scheme === current) return;
  current = scheme;
  Object.assign(colors, scheme === 'dark' ? darkPalette : lightPalette);
}
export function currentColorScheme(): ColorScheme { return current; }

export type Color = string;

export const gradients = {
  dawn:     ['#8B7E9B', '#C4956A'] as const,  // Onboarding, chart reveal
  aurora:   ['#7C8B7E', '#8B7E9B'] as const,  // Premium badge
  nightSky: ['#2D2A26', '#4A4540', '#8B7E9B'] as const,  // Share cards
  premium:  ['#9A8798', '#C89D7B'] as const,  // Premium teasers: dusty rosé → warm sand
} as const;
