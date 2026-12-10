import js from "@eslint/js";
import tseslint from "typescript-eslint";

// Packages that must stay pure (no DOM, DB, UI, network).
const PURE_BANS = [
  { name: "dexie", message: "Pure packages must not depend on the database." },
  { name: "react", message: "Pure packages must not depend on UI." },
  { name: "react-dom", message: "Pure packages must not depend on UI." },
  { name: "zustand", message: "Pure packages must not depend on UI state." },
  { name: "exceljs", message: "Pure packages must not depend on I/O libraries." },
];

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**", "**/*.config.*", "apps/web/public/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["packages/domain/**/*.ts", "packages/engine/**/*.ts", "packages/reference-data/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: PURE_BANS,
          patterns: [
            { group: ["@wealth/data", "@wealth/io", "@wealth/ui", "@wealth/web"], message: "Dependency direction violation (see docs/ARCHITECTURE.md)." },
          ],
        },
      ],
      "no-restricted-globals": ["error", "window", "document", "localStorage", "indexedDB", "fetch"],
    },
  },
  {
    files: ["packages/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["@wealth/*"], message: "domain must not import other workspace packages." }], paths: PURE_BANS }],
    },
  },
);
