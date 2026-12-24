import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// The design prototype (boards for Paper). The real app runs on Petri's server at localhost:3000.
export default defineConfig({ plugins: [react()], server: { fs: { allow: [".."] } } });
