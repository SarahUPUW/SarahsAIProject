/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', "ui-serif", "Georgia", "serif"],
        sans: [
          '"Inter"',
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        leaf: {
          50: "#f3f8f1",
          100: "#e2efde",
          200: "#c4debb",
          300: "#9bc88c",
          400: "#74ad60",
          500: "#549142",
          600: "#3f7331",
          700: "#345b29",
          800: "#2c4924",
          900: "#243d1f",
        },
        cream: {
          50: "#fdfaf3",
          100: "#fbf3e3",
          200: "#f5e6c4",
          300: "#ecd49b",
          400: "#dfba6e",
        },
        terracotta: {
          50: "#fdf5f1",
          100: "#fbe8de",
          200: "#f5cab6",
          300: "#eba582",
          400: "#dc7e54",
          500: "#c9613a",
          600: "#ab4c2c",
          700: "#883a25",
          800: "#683024",
          900: "#502620",
        },
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(36, 61, 31, 0.15)",
        warm: "0 18px 40px -22px rgba(171, 76, 44, 0.35)",
      },
      backgroundImage: {
        "grain-soft":
          "radial-gradient(rgba(116, 173, 96, 0.08) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
