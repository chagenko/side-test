export const config = {
  app: {
    name: 'Siderea',
    version: '1.0.0',
    supportEmail: 'hello@siderea.app',
    privacyUrl: 'https://siderea.app/privacy',
    termsUrl: 'https://siderea.app/terms',
    contactUrl: 'https://siderea.app/contact',
    imprintUrl: 'https://siderea.app/imprint',
  },

  subscription: {
    // Display fallbacks only — the paywall shows the store's localized price when available.
    weeklyPrice: 4.99,
    monthlyPrice: 9.99,
    annualPrice: 49.99,
    lifetimePrice: 149,
    showLifetime: false,        // later, not on the main paywall at launch
    currencySymbol: '€',
    trialDays: 0,               // no free trial at launch (24 h Premium day via the 3-day challenge instead)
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
