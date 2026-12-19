/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],

  theme: {
    extend: {
      colors: {
        page: "#FFF8F0",
        card: "#FFFFFF",
        line: "#F1E5D8",

        primary: {
          DEFAULT: "#F97316",
          hover: "#EA580C",
          soft: "#FFEDD5",
        },

        secondary: "#4B5563",
        heading: "#172033",
      },

      fontFamily: {
        sans: ["Inter", "Cairo", "system-ui", "sans-serif"],
      },
    },
  },

  plugins: [],
};
