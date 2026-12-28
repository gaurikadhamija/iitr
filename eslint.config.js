import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'standalone/**/*', '.standalone-build/**/*', 'standalone-assets/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
