/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Midnight theme colors
        midnight: {
          50: '#f5f7ff',
          100: '#e8ecfd',
          200: '#c5caf8',
          300: '#9486f0',
          400: '#6457e6',
          500: '#5142e0',
          600: '#4535c7',
          700: '#3a2ca8',
          800: '#32248d',
          900: '#2b1f78',
        },
        // Accent colors - cyan and violet glow
        cyan: {
          50: '#edffff',
          100: '#c3f6ff',
          200: '#8be8ff',
          300: '#5bd9ff',
          400: '#2ac9ff',
          500: '#0ab8ff',
          600: '#00a1e6',
          700: '#0088c7',
          800: '#006fa3',
          900: '#005885',
        },
        violet: {
          50: '#f8f5ff',
          100: '#ede9ff',
          200: '#d8d0ff',
          300: '#c5b4ff',
          400: '#b197ff',
          500: '#9c7cff',
          600: '#855cf9',
          700: '#6f3fee',
          800: '#5a2ae5',
          900: '#471ad4',
        },
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-glow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      backdropBlur: {
        'xs': '10px',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        'glow-cyan': '0 0 20px rgba(10, 184, 255, 0.4)',
        'glow-violet': '0 0 20px rgba(156, 124, 255, 0.4)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};