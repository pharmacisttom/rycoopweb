/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef0fb',
          100: '#dfe3f7',
          200: '#bfc6ee',
          300: '#95a0de',
          400: '#6673c8',
          500: '#3f4bb0',
          600: '#2f3a9b',
          700: '#252e86',
          800: '#1e3c72',
          900: '#17166f',
          950: '#0d0c45',
        },
        coop: {
          blue: '#17166f',
          gold: '#c99a2e',
          teal: '#0d9488',
          emerald: '#10b981',
          rose: '#f43f5e',
        }
      },
      fontFamily: {
        heading: ['"Google Sans"', 'Prompt', 'sans-serif'],
        body: ['"Google Sans"', 'Prompt', 'Sarabun', 'Inter', 'sans-serif'],
        display: ['"Google Sans"', 'Kanit', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
