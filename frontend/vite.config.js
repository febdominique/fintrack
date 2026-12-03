import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev   : `npm run dev` -> http://localhost:5173, request /api diteruskan ke Laravel (http://127.0.0.1:8000).
// Build : `npm run build` -> hasil langsung ke ../backend/public sehingga Laravel melayani SPA + API di satu domain.
export default defineConfig({
  clearScreen: false,
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: process.env.VITE_BACKEND_URL || "http://127.0.0.1:8000",
        changeOrigin: false,
      },
      "/sanctum": {
        target: process.env.VITE_BACKEND_URL || "http://127.0.0.1:8000",
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: "../backend/public",
    emptyOutDir: false, // jangan hapus index.php / .htaccess milik Laravel
    assetsDir: "assets",
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("recharts") || id.includes("d3-")) {
            return "vendor-charts";
          }
          if (id.includes("lucide-react")) {
            return "vendor-icons";
          }
          if (
            id.includes("react-dom")
            || id.includes("/react/")
            || id.includes("\\react\\")
            || id.includes("/scheduler/")
            || id.includes("\\scheduler\\")
          ) {
            return "vendor-react";
          }
        },
      },
    },
  },
});
