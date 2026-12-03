const path = require('node:path');
// npm puede instalar Expo Modules Core dentro de Expo en lugar de elevarlo a la raíz.
const expoDirectory = path.dirname(require.resolve('expo/package.json'));
const modulesCoreDirectory = path.dirname(
  require.resolve('expo-modules-core/package.json', { paths: [expoDirectory] }),
);

module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^expo-modules-core$': modulesCoreDirectory,
    '^expo-modules-core/(.*)$': `${modulesCoreDirectory}/$1`,
  },
  testPathIgnorePatterns: ['/node_modules/', '/.local-setup/'],
  modulePathIgnorePatterns: ['<rootDir>/.local-setup/'],
  collectCoverageFrom: ['src/utils/**/*.ts', 'src/services/places.service.ts'],
};
