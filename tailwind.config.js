/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        "bg-secondary": "var(--bg-secondary)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        text: "var(--text)",
        "text-secondary": "var(--text-secondary)",
        border: "var(--border)",
        ring: "var(--ring)",
        accent: {
          blue: "var(--accent-blue)",
          green: "var(--accent-green)",
          orange: "var(--accent-orange)",
          purple: "var(--accent-purple)",
        },
        brand: {
          pink: "var(--brand-pink)",
          yellow: "var(--brand-yellow)",
          teal: "var(--brand-teal)",
        },
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
      },
      boxShadow: {
        soft: "0 10px 30px -12px var(--shadow)",
        card: "0 18px 40px -18px var(--shadow)",
        float: "0 20px 50px -16px var(--shadow)",
      },
      fontFamily: {
        sans: ['"Nunito Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Baloo 2"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [],
};
