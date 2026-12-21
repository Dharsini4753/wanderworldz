import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: false,
  vite: {
    // Firebase Hosting serves from the root, GitHub Pages serves from the repo
    // subpath. VITE_BASE_PATH lets CI pick the subpath without touching this file.
    base: process.env["VITE_BASE_PATH"] || "/",
    environments: {
      client: {
        build: {
          outDir: "dist",
        },
      },
      ssr: {
        build: {
          outDir: ".tanstack/server",
        },
      },
    },
  },
  tanstackStart: {
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/index",
        crawlLinks: false,
      },
    },
  },
});
