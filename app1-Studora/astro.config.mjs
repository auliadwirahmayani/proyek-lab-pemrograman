// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Output statis: hasil build di dist/ diunggah ke Cloudflare Pages.
// Bagian server (API) ada di folder functions/ (Cloudflare Pages Functions).
export default defineConfig({
  // Alamat situs, dipakai untuk tautan kanonik dan meta Open Graph (SEO).
  site: "https://semestar.pages.dev",
  output: "static",
  // Milestone 14: semua CSS dan skrip menjadi file sendiri di /_astro/, tidak
  // ditempel di dalam HTML. Dengan begitu aturan keamanan CSP di
  // public/_headers bisa melarang skrip/gaya "tempelan" (inline) sama sekali.
  build: {
    inlineStylesheets: "never",
  },
  vite: {
    plugins: [tailwindcss()],
    build: {
      // 0 = skrip kecil pun tidak ditempel ke HTML (lihat catatan build di atas).
      assetsInlineLimit: 0,
    },
  },
});
