import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: '#1A1208',
        cream: '#F5EDE3',
        blush: '#EDE0D4',
        terracotta: '#C97B5A',
        'terra-dark': '#A85E3E',
        brown: '#2D1F0E',
        'brown-mid': '#6B4A30',
        'brown-light': '#9C7556',
        card: '#F9F3ED',
        border: '#DDD0C3',
        offwhite: '#FFFAF7',
        green: '#5C9E6A',
        'green-dark': '#3E7A4A',
        red: '#A84444',
        'red-bg': 'rgba(168, 68, 68, 0.1)',
        'green-bg': 'rgba(92, 158, 106, 0.1)',
        'terra-bg': 'rgba(201, 123, 90, 0.1)'
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
