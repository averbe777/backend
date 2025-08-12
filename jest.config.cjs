/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>"],
  testMatch: ["**/__tests__/**/*.test.ts"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  transform: { "^.+\\.(t|j)sx?$": "@swc/jest" },

  collectCoverage: true,
  collectCoverageFrom: [
    "app/api/genres/**/*.ts",
    "app/api/authors/**/*.ts",
    "app/api/books/**/*.ts",
    "app/api/auth/**/*.ts",
    "!app/api/auth/[...nextauth]/**",
    "!**/*.d.ts"
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov"],

  coverageThreshold: {
    "./app/api/genres/**/*.ts": { lines: 90, statements: 90, functions: 90, branches: 80 },
    "./app/api/authors/**/*.ts": { lines: 90, statements: 90, functions: 90, branches: 80 },
    "./app/api/books/**/*.ts": { lines: 90, statements: 90, functions: 90, branches: 80 },
    "./app/api/auth/login/**/*.ts":    { lines: 90, statements: 90, functions: 100, branches: 80 },
    "./app/api/auth/register/**/*.ts": { lines: 90, statements: 90, functions: 100, branches: 80 },
  }
}
