/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        night:      '#2D2A26',
        dusk:       '#4A4540',
        fog:        '#9B9389',
        mist:       '#D4CEC6',
        cloud:      '#F0EDE8',
        linen:      '#FAF8F5',
        sage:       '#7C8B7E',
        amber:      '#C4956A',
        twilight:   '#8B7E9B',
        mars:       '#B05B5B',
        'deep-night': '#1A1816',
        ember:      '#252220',
        moonlight:  '#F5F2EE',
      },
      fontFamily: {
        cormorant:          ['CormorantGaramond-Regular', 'serif'],
        'cormorant-medium': ['CormorantGaramond-Medium', 'serif'],
        'cormorant-italic': ['CormorantGaramond-Italic', 'serif'],
        inter:              ['Inter-Regular', 'sans-serif'],
        'inter-medium':     ['Inter-Medium', 'sans-serif'],
        'inter-semibold':   ['Inter-SemiBold', 'sans-serif'],
      },
      borderRadius: {
        card:  '12px',
        pill:  '100px',
        modal: '20px',
      },
    },
  },
  plugins: [],
};
