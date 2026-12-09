import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// base: GitHub Pages sirve el sitio en /rangot4-web-oficial/
export default defineConfig({
  base: process.env.RANGOT4_BASE ?? "/rangot4-web-oficial/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: { chunkSizeWarningLimit: 1500 },
});
