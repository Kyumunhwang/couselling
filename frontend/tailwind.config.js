/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        admission: {
          light: '#E3F2FD',
          DEFAULT: '#1E88E5',
          dark: '#0D47A1',
        },
        homeroom: {
          light: '#E8F5E9',
          DEFAULT: '#4CAF50',
          dark: '#1B5E20',
        },
        subject: {
          light: '#FFF3E0',
          DEFAULT: '#FF9800',
          dark: '#E65100',
        },
        staff: {
          light: '#F5F5F5',
          DEFAULT: '#9E9E9E',
          dark: '#212121',
        },
        danger: {
          light: '#FFEBEE',
          DEFAULT: '#F44336',
          dark: '#B71C1C',
        }
      }
    },
  },
  plugins: [],
}
