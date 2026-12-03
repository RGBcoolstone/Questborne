/** Questborne "fantasy academy" palette: midnight navy, brass gold, royal violet. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        deep: '#070920', night: '#0A0D26', panel: '#141A45', line: '#2A3170',
        ink: '#F3EEDC', mute: '#A8ADD6',
        violet: '#6C4DF0', gold: '#E0B84A', cyan: '#19D3F3', mint: '#3DDC97', coral: '#FF6B81',
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
