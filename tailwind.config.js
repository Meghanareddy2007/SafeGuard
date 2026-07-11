/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary = Purple (#6A0DAD shades)
        primary: {
          50:  '#f5eeff',
          100: '#e9d8ff',
          200: '#d3b0ff',
          300: '#b980ff',
          400: '#a855f7',   // light purple accent
          500: '#8b2fc9',   // medium purple
          600: '#6A0DAD',   // brand purple
          700: '#530a87',
          800: '#3d0764',
          900: '#280448',
        },
        // Pink accent palette
        pink: {
          50:  '#fff0f6',
          100: '#ffe0ee',
          200: '#ffc2dc',
          300: '#ff94c0',
          400: '#f472b6',   // main pink accent
          500: '#ec4899',
          600: '#db2777',
          700: '#be185d',
          800: '#9d174d',
          900: '#831843',
        },
        // Danger = Red (SOS)
        danger: {
          50:  '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        // Slate remapped to purple-dark tones
        slate: {
          300: '#e9d8ff',
          400: '#c4a8e8',
          500: '#9b72cc',
          600: '#7a4faa',
          700: '#4a1f7a',
          800: '#2d1054',
          900: '#1a0836',
          950: '#0f0520',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'sos-pulse': 'sos-pulse 1.5s ease-in-out infinite',
      },
      keyframes: {
        'sos-pulse': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.05)', opacity: '0.8' },
        },
      },
    },
  },
  plugins: [],
};
