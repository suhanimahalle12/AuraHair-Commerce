import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import prettier from "eslint-config-prettier";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  prettier,
  {
    rules: {
      "no-console": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    ignores: [
      "node_modules/**",
      "**/node_modules/**",
      ".next/**",
      "frontend/.next/**",
      "backend/.next/**",
      "**/next-env.d.ts",
      "out/**",
      "coverage/**",
      "**/public/**",
      "E-commerce Platform UI/**",
    ],
  },
];

export default eslintConfig;
