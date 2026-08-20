/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        mist: '#F6F8F9',
        paper: '#FFFFFF',
        ink: '#1C2531',
        'ink-soft': '#4C5A68',
        line: '#E2E8EC',
        teal: {
          DEFAULT: '#3C7A7A',
          deep: '#295858',
          soft: '#DCEBEA',
        },
        sage: {
          DEFAULT: '#7EA687',
          soft: '#E5EFE7',
        },
        coral: {
          DEFAULT: '#DD6E56',
          soft: '#FBEAE5',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.12)', opacity: '1' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.6' },
          '100%': { transform: 'scale(1.9)', opacity: '0' },
        },
      },
      animation: {
        breathe: 'breathe 2.6s ease-in-out infinite',
        pulseRing: 'pulseRing 2.2s cubic-bezier(0.2,0.6,0.4,1) infinite',
      },
    },
  },
  plugins: [],
};
