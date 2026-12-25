import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        cream: "rgb(var(--color-cream) / <alpha-value>)",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        concrete: "rgb(var(--color-concrete) / <alpha-value>)",
        leaf: "rgb(var(--color-leaf) / <alpha-value>)",
        lime: "rgb(var(--color-lime) / <alpha-value>)",
        rust: "rgb(var(--color-rust) / <alpha-value>)",
        recess: "rgb(var(--color-recess) / <alpha-value>)",
        field: "rgb(var(--color-field) / <alpha-value>)",
        popover: "rgb(var(--color-popover) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-body)", "monospace"],
        serif: ["var(--font-display)", "sans-serif"],
      },
      boxShadow: {
        card: "var(--shadow-card)",
        glow: "var(--shadow-glow)",
      },
    },
  },
  plugins: [],
} satisfies Config;
