/** Brand colours come from the Miva logo: navy, red, gold, white. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: { navy: '#02314F', red: '#D6202F', gold: '#B9A07A', ivory: '#F5F2EA', night: '#0F2142', line: '#e3dccd' },
      fontFamily: { serif: ['"Cormorant Garamond"', 'Georgia', 'serif'], sans: ['Figtree', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
