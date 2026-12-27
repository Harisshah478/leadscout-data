import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "node_modules/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "src/styles/**",
    "data/**",
    // Legacy static site — deleted in Phase 7, linted by nobody.
    "js/**",
    "css/**",
    "assets/**",
    // Legacy jsdom suite — replaced by Vitest/Playwright in Phase 6.
    "tests/**/*.js",
    "tests/lib/**",
  ]),
]);

export default eslintConfig;
