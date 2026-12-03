const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const ignored = config.resolver.blockList;
// Las herramientas y exportaciones locales no forman parte de la aplicación.
config.resolver.blockList = [
  ...(Array.isArray(ignored) ? ignored : ignored ? [ignored] : []),
  /[\\/]\.local-setup[\\/]/,
];

module.exports = config;
