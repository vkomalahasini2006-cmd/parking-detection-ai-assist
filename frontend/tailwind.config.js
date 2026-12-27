/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        void: "#060913",
        canvas: "#080C18",
        midnight: "#0B1120",
        surface: "#10172A",
        elevated: "#151E35",
        inset: "#1A2440",
        line: "#212D4B",
        "line-strong": "#33426B",
        violet: {
          DEFAULT: "#8B7CF6",
          hover: "#7A69F0",
          soft: "rgba(139, 124, 246, 0.14)",
          mist: "#C4BCFC",
        },
        azure: {
          DEFAULT: "#7EA8FF",
          soft: "rgba(126, 168, 255, 0.14)",
        },
        emerald: {
          status: "#34D399",
        },
        navy: "#F1F5FF",
        ink: "#F1F5FF",
        body: "#B1BDD8",
        muted: "#7D8FB3",
        primary: {
          DEFAULT: "#8B7CF6",
          dark: "#7463EC",
          soft: "rgba(139, 124, 246, 0.14)",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 20px 50px -24px rgba(0, 0, 0, 0.65)",
        soft: "0 8px 24px -12px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};
