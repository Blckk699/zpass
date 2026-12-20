import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Native shells (Capacitor) have their own package.json and generated sources.
    "apps/**",
    // Agent worktrees and local tooling: full repo copies, linted in their own checkouts.
    ".claude/**",
  ]),
]);

export default eslintConfig;
