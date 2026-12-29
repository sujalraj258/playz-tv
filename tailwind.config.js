/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        playz: {
          bg: '#090b10',
          panel: '#111520',
          card: '#161b29',
          border: '#22293d',
          accent: '#6366f1',
          accentHover: '#818cf8',
          cyan: '#06b6d4',
          live: '#ef4444'
        }
      }
    }
  },
  plugins: []
};
