/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: "#155eef",
        accent: "#12b76a",
        ink: "#0f172a",
        surface: "#ffffff",
        mist: "#f4f7fb",
        line: "#d9e2ef",
        "background-light": "#eef4fb",
        "background-dark": "#0f172a",
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        sans: ["Plus Jakarta Sans", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 60px rgba(15, 23, 42, 0.08)",
        soft: "0 10px 30px rgba(21, 94, 239, 0.12)",
      },
      borderRadius: {
        DEFAULT: "0.75rem",
        lg: "1rem",
        xl: "1.5rem",
        "2xl": "1.75rem",
        "3xl": "2rem",
        full: "9999px",
      },
    },
  },
  plugins: [],
}
