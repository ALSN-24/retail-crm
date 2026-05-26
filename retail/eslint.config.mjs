/**
 * eslint.config.mjs — ESLint flat config (ESLint 9+)
 *
 * Extends Next.js recommended rules:
 *   next/core-web-vitals  — performance and accessibility rules
 *   next/typescript       — TypeScript-aware rules via @typescript-eslint
 *
 * Custom rule overrides:
 *   no-unused-vars (warn, not error):
 *     Variables prefixed with _ are intentionally unused (e.g. _request in
 *     DELETE handlers that receive a NextRequest but don't use it). Warn
 *     rather than error so the build does not fail for these cases.
 *
 *   no-explicit-any (warn, not error):
 *     The DB query helpers use generic types which occasionally require `any`
 *     in type assertions for DB rows. Warn to flag new occurrences without
 *     blocking the build.
 *
 *   no-img-element (off):
 *     This project does not use Next.js Image Optimization. All images are
 *     SVGs loaded via lucide-react, so this rule is not applicable.
 */
import { dirname } from 'path'
import { fileURLToPath } from 'url'
import { FlatCompat } from '@eslint/eslintrc'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const compat = new FlatCompat({ baseDirectory: __dirname })

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@next/next/no-img-element': 'off',
    },
  },
]

export default eslintConfig
