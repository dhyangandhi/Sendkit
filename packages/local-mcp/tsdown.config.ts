import { defineConfig } from "tsdown";

export default defineConfig({
    entry: ["src/index.ts"],
    format: ["esm"],
    dts: true,
    sourcemap: true,
    clean: true,
    platform: "node",
    target: "node20",
    outDir: "dist",
    outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
    deps: {
        neverBundle: ["@dhyangandhi1/sendkit-core", "modelcontextprotocol/sdk", "zod"],
    },
})
