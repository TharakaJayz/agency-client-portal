import base from '@agency/config/eslint';

export default [
  ...base,
  { ignores: ['src/generated/**'] },
  {
    rules: {
      // NestJS injects dependencies using constructor parameter types, which
      // must stay real (runtime) imports. `import type` would silently break DI.
      '@typescript-eslint/consistent-type-imports': 'off',
      // Nest modules are intentionally empty classes with a decorator.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
];
