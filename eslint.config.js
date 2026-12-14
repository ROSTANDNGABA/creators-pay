const expo = require('eslint-config-expo/flat');
module.exports = [
  ...expo,
  { ignores: ['node_modules/', 'dist/', 'admin-web/', 'supabase/', '.expo/', 'scripts/'] },
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/^#[0-9A-Fa-f]{3,8}$/]",
          message: 'Couleur codée en dur interdite : utiliser src/theme/tokens.ts.',
        },
      ],
    },
  },
  { files: ['__tests__/**'], rules: { '@typescript-eslint/no-require-imports': 'off', 'import/first': 'off' } },
  { files: ['src/theme/**', '__tests__/**', 'jest.setup.ts'], rules: { 'no-restricted-syntax': 'off' } },
];
