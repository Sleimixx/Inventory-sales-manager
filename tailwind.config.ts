import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      spacing: {
        "18": "4.5rem",  // 72px — clears the 56px mobile top bar
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: { DEFAULT: "#16181D", 2: "#1F2228", 3: "#22252C", line: "#2C3038", soft: "#A9ADB6" },
        ground: "#F6F5F1",
        sand: { DEFAULT: "#ECEAE3", line: "#E7E5DE", soft: "#F0EEE8", input: "#D9D6CC", head: "#FAFAF7" },
        muted: "#5B606B",
        accent: { DEFAULT: "#0E7C66", dark: "#0B5E4E", light: "#E3F2EE", bright: "#2FBF9B", pale: "#9FD8C8", active: "#24302D" },
        amber: { chip: "#FDF1DC", text: "#8A4B06", bar: "#D97706" },
        loss: "#B42318",
        line: {
          purple: "#a78bfa",
          lightblue: "#7dd3fc",
          red: "#ef4444",
          green: "#22c55e",
          yellow: "#eab308",
          grey: "#9ca3af",
          pink: "#f9a8d4",
        },
      },
    },
  },
  plugins: [],
};

export default config;
