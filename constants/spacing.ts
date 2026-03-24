// Base unit: 4px
export const spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  '2xl': 32,
  '3xl': 48,
  '4xl': 64,
} as const;

export const radius = {
  card:  12,
  pill:  100,
  modal: 20,
} as const;

export const iconSize = {
  sm: 20,
  md: 32,
  lg: 48,
  xl: 72,
} as const;

export type SpacingKey = keyof typeof spacing;
