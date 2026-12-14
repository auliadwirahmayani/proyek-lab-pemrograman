// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Output statis: hasil build di dist/ diunggah ke Cloudflare Pages.
// Bagian server (API) ada di folder functions/ (Cloudflare Pages Functions).
export default defineConfig({
  // Alamat situs, dipakai untuk tautan kanonik dan meta Open Graph (SEO).
  site: "https://semestar.pages.dev",
  output: "static",
  vite: {
    plugins: [tailwindcss()],
  },
});
