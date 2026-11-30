import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // react-hooks/set-state-in-effect is a React Compiler rule that
      // flags a pattern this codebase uses deliberately: effects that
      // reset fetch state when their inputs become invalid (log scans),
      // clear stale wallet data on account change (W4-04), and default
      // a claim selector when its list loads. Those are intentional
      // syncs, not cascading renders. Kept as a warning so the pattern
      // still surfaces for review, without failing the lint.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
);
