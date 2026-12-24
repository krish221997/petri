export default {
  darkMode: "class",
  content: { relative: true, files: ["./index.html", "./app.html", "./src/**/*.{ts,tsx}"] },
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], mono: ["DM Mono", "ui-monospace", "monospace"] },
      colors: {
        ground: "var(--ground)", ground2: "var(--ground2)", card: "var(--card)", ink: "var(--ink)", muted: "var(--muted)", faint: "var(--faint)",
        line: "var(--line)", strong: "var(--strong)", green: "var(--green)", greenink: "var(--greenink)", agar: "var(--agar)", agarink: "var(--agarink)",
        amber: "var(--amber)", amberbg: "var(--amberbg)", indigo: "var(--indigo)", indigobg: "var(--indigobg)", danger: "var(--danger)",
      },
      borderRadius: { control: "10px", panel: "12px", card: "14px", surface: "20px" },
      fontSize: { 11: ["11px", "15px"], 12: ["12px", "17px"], 13: ["13px", "19px"] },
    },
  },
  plugins: [],
};
