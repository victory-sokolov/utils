import sharedConfig from '@vsokolov/oxc-config/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [sharedConfig],
    // Oxlint does not inherit `env` or `ignorePatterns` through `extends`.
    env: sharedConfig.env,
    // Keep the project's existing non-type-aware lint behavior.
    options: {
        typeAware: false,
        typeCheck: false
    },
    ignorePatterns: [
        ...sharedConfig.ignorePatterns,
        'docs/**',
        '**/*.cjs',
        'rollup.config.js',
        'vite.config.ts',
        'oxlint.config.ts',
        'oxfmt.config.ts'
    ],
    rules: {
        curly: 'off',
        'eslint/require-unicode-regexp': 'off',
        'eslint/no-underscore-dangle': 'off',
        'eslint/one-var': 'off',
        'eslint/logical-assignment-operators': 'off',
        'unicorn/prefer-ternary': 'off',
        'unicorn/prefer-import-meta-properties': 'off',
        'unicorn/prefer-module': 'off',
        'unicorn/no-null': 'off',
        'unicorn/number-literal-case': 'off',
        'import/no-nodejs-modules': 'off',
        'no-magic-numbers': 'off',
        'oxc/no-optional-chaining': 'off',
        'id-length': 'off',
        'max-lines': ['warn', { max: 500 }],
        'func-style': 'off',
        'max-classes-per-file': 'off',
        'max-params': 'off',
        'max-statements': 'off',
        'sort-imports': 'off',
        'import/unambiguous': 'off',
        'func-names': 'off',
        'no-plusplus': 'off',
        'prefer-destructuring': 'off',
        'prefer-template': 'off',
        'prefer-for-of': 'off',
        'no-async-await': 'off',
        'consistent-function-scoping': 'off',
        'jest/require-hook': 'off',
        'vitest/require-hook': 'off',
        'react/button-has-type': 'off',
        'react/display-name': 'off',
        'react/function-component-definition': 'off',
        'react/no-multi-comp': 'off'
    }
})
