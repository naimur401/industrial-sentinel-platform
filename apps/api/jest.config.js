"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config = {
    moduleFileExtensions: ['js', 'json', 'ts'],
    rootDir: '.',
    testRegex: '.*\\.spec\\.ts$',
    transform: {
        '^.+\\.(t|j)s$': ['ts-jest', {
                tsconfig: {
                    module: 'CommonJS',
                    target: 'ES2021',
                    esModuleInterop: true,
                    allowSyntheticDefaultImports: true,
                },
            }],
    },
    testEnvironment: 'node',
    moduleNameMapper: {
        '^src/(.*)$': '<rootDir>/src/',
    },
};
exports.default = config;
//# sourceMappingURL=jest.config.js.map