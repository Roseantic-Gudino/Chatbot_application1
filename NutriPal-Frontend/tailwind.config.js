/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // This enables the dark mode toggle
  theme: {
    extend: {
      fontFamily: {
        inter: ['Inter', 'sans-serif'], // Adds the 'Inter' font
      },
      // Adds custom animations for the chatbot
      animation: {
        'slide-in': 'slide-in 0.5s ease-out forwards',
        'bounce-fast': 'bounce 1s infinite 0.1s',
        'bounce-medium': 'bounce 1s infinite 0.2s',
        'bounce-slow': 'bounce 1s infinite 0.3s',
      },
      keyframes: {
        'slide-in': {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      }
    },
  },
  plugins: [],
}
