import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: false,
  vite: {
    base: "/wanderworldz/",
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
    server: { entry: "server" },
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/404",
      },
    },
    prerender: {
      enabled: true,
      crawlLinks: true,
    },
  },
});
