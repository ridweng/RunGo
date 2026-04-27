import type { Config } from "jest";

const config: Config = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: ".*\\.(spec|e2e-spec)\\.ts$",
  transform: {
    "^.+\\.(t|j)s$": "ts-jest",
  },
  collectCoverageFrom: ["src/**/*.(t|j)s"],
  coverageDirectory: "coverage",
  testEnvironment: "node",
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^@rungo/shared$": "<rootDir>/../../packages/shared/src/index.ts",
    "^@rungo/types$": "<rootDir>/../../packages/types/src/index.ts",
    "^@rungo/config$": "<rootDir>/../../packages/config/src/index.ts",
  },
};

export default config;
