import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(root, "client"),
  plugins: [react()],
  resolve: {
    alias: {
      "@": root,
      "@shared": resolve(root, "shared"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: resolve(root, "dist/client"),
    emptyOutDir: true,
  },
});
