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
        woods: {
          50: "#f3faf4",
          100: "#e3f4e6",
          200: "#c8e8ce",
          300: "#9dd4a9",
          400: "#6bb87d",
          500: "#45995d",
          600: "#347c49",
          700: "#2b623c",
          800: "#254f33",
          900: "#1f412b",
          950: "#0f2318",
        },
        ink: {
          50: "#f6f7f6",
          100: "#e3e5e3",
          200: "#c7cbc7",
          300: "#a3a9a3",
          400: "#7d857d",
          500: "#626a62",
          600: "#4d544d",
          700: "#404640",
          800: "#363b36",
          900: "#1c1f1c",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
