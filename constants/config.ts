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
  },

  notifications: {
    morningHour: 8,
    eveningHour: 20,
  },

  ai: {
    models: {
      reading:       'claude-sonnet-4-5-20251001',
      horoscope:     'claude-haiku-4-5-20251001',
      prompt:        'claude-haiku-4-5-20251001',
      weeklyReading: 'claude-sonnet-4-5-20251001',
      transitExplain:'claude-haiku-4-5-20251001',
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
