import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The public guide only imports browser-safe, in-memory planning code.
// This build has no Tauri entrypoint, desktop feature flags or environment files.
export default defineConfig({
  envFile: false,
  publicDir: false,
  resolve: { alias: { "./native": fileURLToPath(new URL("./browser.ts", import.meta.url)) } },
  plugins: [
    {
      name: "sample-packet-font",
      generateBundle() {
        for (const fileName of ["NotoSans-Regular.ttf", "LICENSE.txt"]) {
          const source = fileName === "LICENSE.txt" ? "LICENSE" : fileName;
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(new URL("../../apps/desktop/public/fonts/" + source, import.meta.url)),
          });
        }
      },
    },
  ],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: fileURLToPath(new URL("../assets/home/live", import.meta.url)),
    lib: {
      entry: fileURLToPath(new URL("./demo.tsx", import.meta.url)),
      formats: ["es"],
      fileName: () => "demo.js",
    },
    rollupOptions: { output: { chunkFileNames: "sample-[name]-[hash].js" } },
    minify: "esbuild",
    chunkSizeWarningLimit: 6200,
  },
});
