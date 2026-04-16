import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          bg: 'var(--bg)',
          bg2: 'var(--bg2)',
          bg3: 'var(--bg3)',
          bg4: 'var(--bg4)',
        },
        card: {
          DEFAULT: 'var(--card)',
          2: 'var(--card2)',
        },
        tx: {
          DEFAULT: 'var(--tx)',
          2: 'var(--tx2)',
          3: 'var(--tx3)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          2: 'var(--accent2)',
        },
        blue: 'var(--blue)',
        green: 'var(--green)',
        red: 'var(--red)',
        sep: 'var(--sep)',
      },
      boxShadow: {
        theme: 'var(--shadow)',
        theme2: 'var(--shadow2)',
      },
      fontFamily: {
        sans: [
          'SF Pro Display',
          'SF Pro Text',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
