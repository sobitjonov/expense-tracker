// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // .expo holds Expo's generated route types, which are not ours to lint.
    ignores: ['dist/*', '.expo/*'],
  },
  {
    // The design system is only a system if screens cannot step around it.
    // Hex literals in UI code are how the M6 screens drifted into ten
    // one-off colours. Category colours are data and live in .ts files.
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/features/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
          message: 'Take colours from useTheme() (src/constants/theme.ts), not hex literals.',
        },
        {
          // Found on the phone in M7: Link asChild passes its own `style` to
          // the child, and expo-router's Slot merges it by object spread, which
          // drops a Pressable's function style. Cards, rows and buttons
          // rendered unstyled. Unit tests mock Link, so only lint can see it.
          selector: "JSXAttribute[name.name='asChild']",
          message: 'Navigate with router.push in onPress instead of <Link asChild>: it strips the child style.',
        },
      ],
    },
  },
]);
