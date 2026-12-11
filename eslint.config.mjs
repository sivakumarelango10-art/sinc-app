import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The legacy codebase uses `any` widely at Supabase boundaries. Keep it visible
      // as a warning (tracked in IMPLEMENTATION-REPORT.md) without blocking CI.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Avatars and post media are user-uploaded URLs rendered with <img>.
      '@next/next/no-img-element': 'off',
      // React Compiler advisory rules (eslint-plugin-react-hooks v6+). The legacy views predate
      // them; they flag optimisation opportunities, not runtime bugs. Tracked as tech debt.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
      'react/no-unescaped-entities': 'warn',
    },
  },
  globalIgnores([
    '.next/**',
    '.worktrees/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'apps/**',
    'backend/**',
    'docs/**',
    'reports/**',
    'tests/**',
    'scripts/**',
    'public/sw.js',
    'src/lib/serverPushDispatcher.cjs',
    'supabase/functions/**',
  ]),
]);
