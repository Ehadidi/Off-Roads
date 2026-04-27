/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./{app,components,libs,pages,hooks}/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-expo-arabic)', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#CD973F',
          hover: '#b8843a',
          light: '#f5e6d3',
        },
        secondary: {
          DEFAULT: '#132E4E',
          hover: '#0f2438',
          light: '#1e3a5f',
        },
      },
    },
  },
  plugins: [],
}

