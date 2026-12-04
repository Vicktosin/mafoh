import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@mafoh": path.resolve(__dirname, "packages"), "@": path.resolve(__dirname, ".") } },
  test: { include: ["packages/**/*.test.ts"], environment: "node" },
});
