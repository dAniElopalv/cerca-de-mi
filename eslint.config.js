const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expo,
  prettier,
  { ignores: ['dist/**', 'coverage/**', '.expo/**', '.local-setup/**'] },
  {
    files: ['supabase/functions/**/*.ts'],
    languageOptions: { globals: { Deno: 'readonly' } },
    // Este alias se resuelve con el import map de Deno, no con node_modules.
    rules: { 'import/no-unresolved': ['error', { ignore: ['^@supabase/server$'] }] },
  },
]);
