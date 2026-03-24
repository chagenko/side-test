export const colors = {
  // Core palette
  night:    '#2D2A26',  // Primary text, headings, buttons
  dusk:     '#4A4540',  // Body text
  fog:      '#9B9389',  // Secondary text, captions
  mist:     '#D4CEC6',  // Borders, dividers
  cloud:    '#F0EDE8',  // Cards, input backgrounds
  linen:    '#FAF8F5',  // App background

  // Accents
  sage:     '#7C8B7E',  // Growth, positive, CTA, harmonious aspects
  amber:    '#C4956A',  // Warmth, attention, tense aspects, Sun icon
  twilight: '#8B7E9B',  // Celestial, zodiac/planet icons
  mars:     '#B05B5B',  // Errors, destructive actions

  // Dark mode
  deepNight: '#1A1816',
  ember:     '#252220',
  moonlight: '#F5F2EE',
} as const;

export type Color = (typeof colors)[keyof typeof colors];

export const gradients = {
  dawn:     ['#8B7E9B', '#C4956A'] as const,  // Onboarding, chart reveal
  aurora:   ['#7C8B7E', '#8B7E9B'] as const,  // Premium badge
  nightSky: ['#2D2A26', '#4A4540', '#8B7E9B'] as const,  // Share cards
} as const;
