import type { Config } from "tailwindcss";

export default {
  content: [
    "./client/index.html",
    "./client/src/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./Home.tsx",
    "./TicketAnalytics.tsx",
  ],
  theme: { extend: {} },
  plugins: [],
} satisfies Config;
