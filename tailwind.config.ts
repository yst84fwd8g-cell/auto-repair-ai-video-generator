import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#14171F",
        steel: "#6C7480",
        panel: "#F7F8FA",
        line: "#E6E8EC",
        accent: "#D94D2B",
      },
      boxShadow: {
        soft: "0 24px 80px rgba(20, 23, 31, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
