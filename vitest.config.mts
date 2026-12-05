import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: { alias: { "@mafoh": path.resolve(__dirname, "packages"), "@": path.resolve(__dirname, ".") } },
  test: { include: ["packages/**/*.test.ts"], environment: "node" },
});
