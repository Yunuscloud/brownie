import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brownie: {
          bg: "#241608",
          surface: "#2F1E0E",
          text: "#F8F6F2",
          accent: "#C5A059",
          muted: "#A89885",
        },
        bag: {
          bg: "#F9F2E7",
          surface: "#F1E6D6",
          text: "#47190E",
          accent: "#B48349",
          muted: "#7D5A47",
        },
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
