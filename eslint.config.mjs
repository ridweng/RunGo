import js from "@eslint/js";

export default [
  js.configs.recommended,
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "build/**",
      ".next/**",
      ".turbo/**",
      "apps/mobile/android/**",
      "apps/mobile/ios/**"
    ]
  }
];
