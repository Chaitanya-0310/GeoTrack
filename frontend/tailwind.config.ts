import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "bg-primary": "#050A14",
        "accent-cyan": "#00F5FF",
        "accent-green": "#39FF14",
        "accent-amber": "#FFB800",
        "text-primary": "#E2E8F0",
        "text-muted": "#64748B",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          from: { textShadow: "0 0 10px #00F5FF, 0 0 20px #00F5FF" },
          to: { textShadow: "0 0 20px #00F5FF, 0 0 40px #00F5FF, 0 0 60px #00F5FF" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
