import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080A0F",
        panel: "#111827",
        acid: "#B9F227",
        pulse: "#38BDF8",
        flare: "#FB7185",
      },
      boxShadow: {
        glow: "0 0 40px rgba(56, 189, 248, 0.22)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
} satisfies Config;
