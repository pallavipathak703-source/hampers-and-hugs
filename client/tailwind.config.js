/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blush: {
          50: '#FDF8F7',
          100: '#FAF0ED',
          200: '#F5DDD7',
          300: '#ECC3B8',
          400: '#DEA293',
          500: '#C5897A',
          600: '#B06F60',
          700: '#8E5144',
          800: '#754137',
          900: '#5F342D',
        },
        burgundy: {
          50: '#FDF4F5',
          100: '#F8E6E9',
          200: '#F0CCD2',
          300: '#E2A4AE',
          400: '#D07383',
          500: '#B8495C',
          600: '#9B3345',
          700: '#7E2233',
          800: '#601625',
          900: '#480E1B',
        },
        cream: {
          50: '#FFFDF9',
          100: '#FAF6EE',
          200: '#F4EBDA',
          300: '#E9DAC0',
          400: '#DAC29E',
          500: '#C8A97D',
        },
        softgold: {
          50: '#FBF7EF',
          100: '#F5ECDA',
          200: '#EBD9B5',
          300: '#DEC38E',
          400: '#D0AE6D',
          500: '#C49A52',
          600: '#A8813E',
          700: '#876630',
        },
        rosegold: {
          light: '#E8C5BC',
          DEFAULT: '#C5897A',
          dark: '#9B5B4D',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        handwriting: ['"Dancing Script"', 'cursive'],
      },
      boxShadow: {
        'soft': '0 10px 35px rgba(197, 137, 122, 0.12)',
        'luxe': '0 18px 50px rgba(72, 14, 27, 0.10)',
        'card': '0 4px 20px rgba(44, 36, 36, 0.04)',
      },
    },
  },
  plugins: [],
}
