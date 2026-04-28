/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1A56DB',
        success: '#057A55',
        warning: '#FF5A1F',
        critical: '#E02424',
      },
    },
  },
  plugins: [],
};
