import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

const PROD_SOURCE_FILES = [
  "app/**/*.ts",
  "app/**/*.tsx",
  "components/**/*.ts",
  "components/**/*.tsx",
  "hooks/**/*.ts",
  "hooks/**/*.tsx",
  "lib/**/*.ts",
  "lib/**/*.tsx",
  "proxy.ts",
];

const TEST_FILES = [
  "**/__tests__/**",
  "**/*.test.ts",
  "**/*.test.tsx",
  "test/**",
  "e2e/**",
  "vitest.setup.ts",
];

const sonarErrorRules = Object.fromEntries(
  Object.entries(sonarjs.configs.recommended.rules ?? {})
    .filter(([, sev]) => {
      const level = Array.isArray(sev) ? sev[0] : sev;
      return level !== "off" && level !== 0;
    })
    .map(([rule]) => [rule, "error"])
);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": "error",
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "max-lines": ["error", { max: 150 }],
      "max-params": ["error", 4],
      complexity: ["error", 12],
      "no-nested-ternary": "error",
    },
  },
  {
    files: PROD_SOURCE_FILES,
    ignores: TEST_FILES,
    plugins: { sonarjs },
    rules: {
      ...sonarErrorRules,
      "sonarjs/cognitive-complexity": ["error", 10],
      "max-lines-per-function": [
        "error",
        { max: 50, skipBlankLines: true, skipComments: true },
      ],
      "max-statements": ["error", 15],
      "max-depth": ["error", 3],
      "react/no-multi-comp": ["error", { ignoreStateless: false }],
    },
  },
  {
    files: TEST_FILES,
    rules: {
      "max-lines": "off",
      "max-params": "off",
    },
  },
  {
    files: ["eslint.config.mjs", "vitest.config.mts", "playwright.config.ts"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
