import eslintConfigLove from 'eslint-config-love'
import eslintConfigPrettier from 'eslint-config-prettier'

export default [
  {
    ...eslintConfigLove,
    files: ['**/*.ts', '**/*.tsx']
  },
  eslintConfigPrettier,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // The 'v' flag is not supported in Safari < 17 and breaks the plugin load
      'require-unicode-regexp': ['error', { requireFlag: 'u' }]
    }
  },
  {
    files: ['vite.config.ts'],
    rules: {
      'no-console': ['error', { allow: ['error'] }]
    }
  },
  {
    files: ['src/logger.ts'],
    rules: {
      'no-console': 'off'
    }
  },
  {
    files: ['src/index.tsx'],
    rules: {
      '@typescript-eslint/prefer-destructuring': 'off'
    }
  },
  {
    ignores: ['dist', 'eslint.config.js']
  }
]
