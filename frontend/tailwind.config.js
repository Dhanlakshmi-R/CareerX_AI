/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        warm: '#F7F8F5',
        card: '#FFFFFF',
        primary: {
          DEFAULT: '#244B35',
          dark: '#1a3a28',
        },
        secondary: '#35664A',
        charcoal: '#202720',
        muted: '#69736A',
        sage: '#EDF1EB',
        surface: '#F0F2EF',
        borderc: '#E2E7E0',
        footer: '#202A23',
        footertext: '#F5F6F2',
        footermuted: '#B6C1B7',
        success: '#39845A',
        warning: '#C28A36',
        error: '#C65C55',
      },
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        btn: '9px',
        card: '14px',
        panel: '18px',
        input: '8px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(32,39,32,0.06)',
        panel: '0 4px 16px rgba(32,39,32,0.06)',
      },
    },
  },
  plugins: [],
};