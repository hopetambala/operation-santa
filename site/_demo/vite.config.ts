import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// The public guide only imports browser-safe, in-memory planning code.
// This build has no Tauri entrypoint, desktop feature flags or environment files.
export default defineConfig({
  envFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: fileURLToPath(new URL("../assets/home/live", import.meta.url)),
    lib: {
      entry: fileURLToPath(new URL("./demo.tsx", import.meta.url)),
      formats: ["es"],
      fileName: () => "demo.js",
    },
    minify: "esbuild",
    chunkSizeWarningLimit: 6200,
  },
});
