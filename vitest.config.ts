import path from "node:path";
import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { exclude: [...configDefaults.exclude, ".claude/**", ".next/**"] },
});
