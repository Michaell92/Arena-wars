import js from "@eslint/js";
import prettier from "@vue/eslint-config-prettier";
import vue from "eslint-plugin-vue";
import globals from "globals";

export default [
  js.configs.recommended,
  ...vue.configs["flat/essential"],
  prettier,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  // Battlefield is unambiguous inside this project.
  { rules: { "vue/multi-word-component-names": "off" } },
];
