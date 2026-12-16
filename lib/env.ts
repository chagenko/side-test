/** Sandbox = staging Firebase project + simulated purchases + visible banner. Never in store builds. */
export const isSandbox = process.env.EXPO_PUBLIC_APP_ENV === 'sandbox';
