import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
// @ts-expect-error JavaScript compartido con la función del servidor
import { orderFilesHandler } from "./server/order-files.mjs";

// base: GitHub Pages sirve el sitio en /
export default defineConfig({
  base: process.env.RANGOT4_BASE ?? "/",
  plugins: [react(), tailwindcss(), {
    name: "order-files-local-preview",
    configureServer(server) {
      server.middlewares.use("/api/order-files", (req,res) => { void orderFilesHandler(req,res,true); });
    },
  }],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: { chunkSizeWarningLimit: 1500 },
});
