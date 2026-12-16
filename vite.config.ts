import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: false,
  vite: {
    base: "/",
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
