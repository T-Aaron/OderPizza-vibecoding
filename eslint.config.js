import js from '@eslint/js';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '.tools/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': [
        'error',
        { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['apps/web/src/**/*.{js,jsx}'],
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['apps/server/src/**/*.js'],
    ignores: ['apps/server/src/**/*.repo.js', 'apps/server/src/shared/db.js'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.type='MemberExpression'][callee.property.name='query']",
          message:
            'SQL belongs in a feature repository; only shared transaction plumbing is exempt.',
        },
        {
          selector:
            "CallExpression[callee.type='MemberExpression'][callee.property.value='query']",
          message: 'SQL belongs in a feature repository.',
        },
      ],
    },
  },
  {
    files: ['apps/server/src/**/*.controller.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['pg', 'bcryptjs'],
          patterns: [
            '**/*.repo.js',
            '**/*.entity.js',
            '**/*.rules.js',
            '**/*.policy.js',
            '**/shared/db.js',
          ],
        },
      ],
    },
  },
  {
    files: ['apps/server/src/**/*.service.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express', 'pg'],
          patterns: [
            '**/*.controller.js',
            '**/*.dto.js',
            '**/*.routes.js',
            '../**/*.repo.js',
          ],
        },
      ],
    },
  },
  {
    files: [
      'apps/server/src/**/*.entity.js',
      'apps/server/src/**/*.rules.js',
      'apps/server/src/**/*.policy.js',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express', 'pg', 'bcryptjs', 'node-pg-migrate'],
          patterns: [
            'node:*',
            '**/*.repo.js',
            '**/*.service.js',
            '**/*.controller.js',
            '**/*.dto.js',
            '**/*.routes.js',
            '**/shared/db.js',
            '**/shared/config.js',
          ],
        },
      ],
      'no-restricted-globals': ['error', 'process'],
    },
  },
  {
    files: ['apps/server/src/**/*.entity.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express', 'pg', 'bcryptjs', 'node-pg-migrate'],
          patterns: [
            'node:*',
            '**/*.repo.js',
            '**/*.service.js',
            '**/*.controller.js',
            '**/*.dto.js',
            '**/*.routes.js',
            '**/*.rules.js',
            '**/*.policy.js',
            '**/shared/db.js',
            '**/shared/config.js',
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MethodDefinition[kind!='constructor']",
          message:
            'Entities are data classes; move behavior to rules/policy or a service.',
        },
        {
          selector: 'FunctionDeclaration',
          message:
            'Pure rules belong in *.rules.js or *.policy.js, not entity files.',
        },
        {
          selector: 'ArrowFunctionExpression',
          message: 'Entity files contain constructors and fields only.',
        },
        {
          selector: 'CallExpression',
          message: 'Entity constructors must only assign supplied data.',
        },
        {
          selector: 'NewExpression',
          message:
            'Create dependencies and derived values outside entity constructors.',
        },
        {
          selector: 'ThrowStatement',
          message:
            'Validation belongs in DTOs/rules or services, not data entities.',
        },
      ],
    },
  },
  {
    files: ['apps/server/src/**/*.dto.js', 'apps/server/src/**/*.errors.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express', 'pg', 'bcryptjs'],
          patterns: [
            'node:*',
            '**/*.repo.js',
            '**/*.service.js',
            '**/*.controller.js',
            '**/*.routes.js',
            '**/*.rules.js',
            '**/*.policy.js',
            '**/shared/db.js',
            '**/shared/config.js',
          ],
        },
      ],
    },
  },
  {
    files: ['apps/server/src/**/*.repo.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express'],
          patterns: [
            '**/*.service.js',
            '**/*.controller.js',
            '**/*.dto.js',
            '**/*.rules.js',
            '**/*.policy.js',
            '**/shared/db.js',
          ],
        },
      ],
    },
  },
  {
    files: ['apps/server/src/shared/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            '**/auth/**',
            '**/menu/**',
            '**/orders/**',
            '**/database/**',
            '**/health/**',
          ],
        },
      ],
    },
  },
];
