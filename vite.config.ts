import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/")) return "vendor";
          if (id.endsWith(".json") && id.includes("/data/")) return "catalogo";
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{js,css,html,png,svg,webp}"] },
      manifest: {
        name: "Sillage · Laboratorio de perfumería",
        short_name: "Sillage",
        lang: "es-CL",
        start_url: "./",
        display: "standalone",
        background_color: "#faf8f3",
        theme_color: "#193e36",
        icons: [192, 512].map((n) => ({
          src: "icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
