import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#101828", navy: "#101c36", teal: "#14b8a6" }, boxShadow: { soft: "0 18px 50px rgba(16,24,40,.08)" } } },
  plugins: []
};
export default config;