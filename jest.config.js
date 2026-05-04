module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': 'ts-jest'
  },
  roots: ['<rootDir>'],
  moduleDirectories: ['node_modules', '.'],
  transformIgnorePatterns: [
    'node_modules/(?!(inquirer|@inquirer|chalk|#ansi-styles)/)'
  ],
};
