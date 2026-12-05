export default {
  clearMocks: true,
  transform: {},
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/tests/cache-reset.js"],
  setupFiles: ["<rootDir>/tests/setup.js"],
  coverageProvider: "v8",
  testPathIgnorePatterns: ["<rootDir>/node_modules/"],
  coveragePathIgnorePatterns: ["<rootDir>/node_modules/"],
};
