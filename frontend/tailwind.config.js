import forms from '@tailwindcss/forms';

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        primary: { 50: '#F8FAFC', 100: '#F1F5F9', 500: '#334155', 600: '#0F172A', 700: '#020617' },
        gold: { 50: '#FFFBEB', 100: '#FEF3C7', 400: '#FBBF24', 500: '#D97706', 600: '#B45309' },
        accent: { 400: '#FBBF24', 500: '#D97706' },
        success: { 50: '#ECFDF5', 500: '#059669' },
        danger: { 50: '#FEF2F2', 500: '#DC2626' },
      },
    },
  },
  plugins: [forms],
};
