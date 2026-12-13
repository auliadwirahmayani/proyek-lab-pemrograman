// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Output statis: hasil build di dist/ diunggah ke Cloudflare Pages.
// Bagian server (API) ada di folder functions/ (Cloudflare Pages Functions).
export default defineConfig({
  output: "static",
  vite: {
    plugins: [tailwindcss()],
  },
});
