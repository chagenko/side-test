import { TextStyle } from 'react-native';

export const typography = {
  display: {
    fontFamily: 'CormorantGaramond-Regular',
    fontSize: 36,
    lineHeight: 43,
    fontWeight: '400',
  } satisfies TextStyle,

  heading: {
    fontFamily: 'CormorantGaramond-Medium',
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '500',
  } satisfies TextStyle,

  body: {
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    lineHeight: 25,
    fontWeight: '400',
  } satisfies TextStyle,

  caption: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    fontWeight: '500',
  } satisfies TextStyle,

  label: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontWeight: '600',
  } satisfies TextStyle,

  intention: {
    fontFamily: 'CormorantGaramond-Italic',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '400',
    fontStyle: 'italic',
  } satisfies TextStyle,
} as const;

export type TypographyKey = keyof typeof typography;
