export const config = {
  app: {
    name: 'Siderea',
    version: '1.0.0',
    supportEmail: 'hello@siderea.app',
    privacyUrl: 'https://siderea.app/privacy',
    termsUrl: 'https://siderea.app/terms',
  },

  subscription: {
    monthlyPrice: 4.99,
    annualPrice: 39.99,
    currencySymbol: '€',
    trialDays: 7,
    annualSavingPercent: 33,
    entitlementId: 'premium',
    /**
     * Offer shown next to the 3-day challenge ("or secure Premium now"). Discount TBD:
     * set the label once the RevenueCat offering 'challenge' exists, e.g. '50% off'.
     */
    challengeOffer: { offeringId: 'challenge', discountLabel: null as string | null },
  },

  notifications: {
    morningHour: 8,
    eveningHour: 20,
  },

  ai: {
    models: {
      reading:       'claude-sonnet-5-5', // informational — server uses functions/src/models.ts
      horoscope:     'claude-haiku-5-5',
      prompt:        'claude-haiku-5-5',
      weeklyReading: 'claude-sonnet-5-5',
      transitExplain:'claude-haiku-5-5',
    },
    temperature: {
      reading:       0.7,
      horoscope:     0.6,
      prompt:        0.8,
      weeklyReading: 0.7,
      transitExplain:0.5,
    },
  },

  affiliate: {
    bounty: {
      monthlyConversion: 3,
      annualConversion:  12,
    },
    ambassador: {
      monthlyConversion: 5,
      annualConversion:  18,
      baseMonthly:       100,
    },
  },
} as const;
