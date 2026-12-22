import { FlatCompat } from "@eslint/eslintrc";
import { teztackNext } from "@teztack/eslint-config/next";

// Created here: eslint-config-next 15 patches the ESLint install that loads it
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

/*
  Lint = docs/CONVENTIONS.md + Next/React/jsx-a11y rules + "the look lives in
  src/theme". Layer rules give editor feedback; `bun run test:arch` is the authority.
*/
export default teztackNext({
  tsconfigRootDir: import.meta.dirname,
  // The bill reader's OCR files, copied from node_modules after install (ADR-0003): third-party, minified
  ignores: ["public/ocr/**"],
  nextConfigs: compat.extends("next/core-web-vitals"),
  envModules: ["src/config/env.ts", "src/tests/setup.ts", "playwright.config.ts", "src/mocks/**", "src/scripts/**", "src/middleware.ts"],
  layers: [
    {
      files: ["src/components/**"],
      deny: ["@/features/*", "@/api/*", "@/hooks/*", "@/app/*"],
      message: "components/ are generic: no business code, no API calls. Move this into features/.",
    },
    {
      files: ["src/api/**", "src/lib/**"],
      deny: ["@/features/*", "@/components/*", "@/hooks/*", "react"],
      message: "api/ and lib/ are framework-free: no React, no UI.",
    },
  ],
});
