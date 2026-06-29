import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    plugin: "src/plugin.ts",
    init: "bin/init.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  external: ["react", "vite"],
});
