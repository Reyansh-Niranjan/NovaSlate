/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        background: "var(--color-white-darker)",
        foreground: "var(--color-black)",
      },
      fontFamily: {
        heading: "var(--font-family-heading)",
        sans: "var(--font-family-sans)",
        mono: "var(--font-family-mono)",
      },
    },
  },
  plugins: [],
};
