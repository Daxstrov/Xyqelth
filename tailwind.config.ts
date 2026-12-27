import type { Config } from "tailwindcss";

/*
 * Tailwind is available for utility styling of new backend-driven states.
 * The original Republic of Xyqelth design system lives in app/globals.css
 * and remains the authoritative stylesheet — preflight is disabled so the
 * preserved design is never reset or altered.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  corePlugins: { preflight: false },
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
