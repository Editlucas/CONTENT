// Expo SDK 52+ detecta monorepos automaticamente (pnpm workspaces).
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
