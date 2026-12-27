/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        nsn: {
          navy: '#0B192C',
          navyLight: '#152B49',
          gold: '#D4AF37',
          goldSoft: '#F3E5AB',
          crimson: '#8B1E24',
          ivory: '#FAF8F2',
          slate: '#475569',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
    },
  },
  plugins: [],
};
