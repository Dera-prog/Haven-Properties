import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const base = process.env.VITE_BASE ?? "/";
// The GitHub Pages mirror is marketing-only: no service worker, app routes hand off to Vercel.
const mirror = process.env.VITE_PAGES_MIRROR === "on";

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      selfDestroying: mirror,
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Haven — Property Management",
        short_name: "Haven",
        description:
          "Rent, tenants and repairs in one clear record for landlords and agents in Nigeria.",
        theme_color: "#174F8F",
        background_color: "#F5F6F3",
        display: "standalone",
        start_url: base,
        scope: base,
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Never serve a cached index.html for page loads; stale shells hid shipped fixes.
        navigateFallback: undefined,
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        globIgnores: ["**/og.png"],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.API_PROXY ?? "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});
