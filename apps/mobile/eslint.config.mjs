import { baseConfig } from '@content-os/config/eslint';
import globals from 'globals';

export default [
  ...baseConfig,
  { ignores: ['metro.config.js', 'babel.config.js', 'expo-env.d.ts', 'dist/**'] },
  { languageOptions: { globals: { ...globals.browser } } },
];
