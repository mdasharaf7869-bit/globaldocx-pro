/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F172A',
          700: '#1E293B',
          600: '#334155',
        },
        brand: {
          DEFAULT: '#059669',
          dark: '#047857',
          light: '#D1FAE5',
        },
        paper: '#F8FAFC',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        doc: ['Georgia', '"Times New Roman"', 'Times', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.06), 0 8px 24px -8px rgba(15,23,42,.12)',
        paper: '0 2px 6px rgba(15,23,42,.10), 0 24px 48px -16px rgba(15,23,42,.25)',
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        marquee: 'marquee 60s linear infinite',
        fadeUp: 'fadeUp .25s ease-out both',
      },
    },
  },
  plugins: [],
};
