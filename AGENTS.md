# AGENTS.md

Guidelines for AI coding agents working in this repository.

## Project Overview

`@studiolambda/query` is a lightweight, isomorphic, framework-agnostic async data management library (SWR-style). It has bindings for React 19+ and Solid.js.

It is an npm workspace with two packages:

- **`packages/query`** is the library, published as `@studiolambda/query`. Paths in this file are inside it
  unless they say otherwise.
- **`packages/docs`** is the documentation site, private, served at [query.λ.studio](https://query.xn--wxa.studio).

## Build/Lint/Test Commands

```bash
# Install dependencies
npm install

# Run all tests
npm test

# Run tests in watch mode
npm run dev --workspace packages/query

# Run a single test file, from packages/query
npx vitest run src/query/query.test.ts

# Run tests matching a pattern, from packages/query
npx vitest run -t "can query resources"

# Run with coverage
npm run test:cover

# Lint
npm run lint

# Format code
npm run format

# Check formatting
npm run format:check

# Build the library, then the site
npm run build

# Check the types of the site and of every example in the guides (build first)
npm run typecheck

# Work on the site
npm run dev
```

## Directory Structure

```
packages/
  query/src/
    query/       # Core library (framework-agnostic)
    react/       # React bindings
      hooks/     # useQuery, useQueryBasic, etc.
      components/# QueryProvider, QueryPrefetch, etc.
    solid/       # Solid.js bindings (partial)
  docs/src/
    guides/      # One MDX file for each guide
    pages/       # The landing page, the guide page, the 404
    figures/     # The drawing of the landing page, and `kit/`, which draws it (Anatomy, MIT)
    recorder/    # Charts that the library writes while it runs
    examples/    # The code that the landing page prints
    components/  # The header, the sidebar, the search
    site.ts      # The name, the address and the order of the guides
```

## Documentation Site

- It is a static site: Vite with React Server Components, and components from `@studiolambda/design` only.
- When the behavior of the library changes, update its guide in `packages/docs/src/guides` in the same change.
- To add a guide, write `src/guides/<slug>.mdx` with a `title` and a `description`, and add the slug to `site.ts`.
- A ` ```tsx App.tsx ` block is a file that the other blocks of the guide can import, and `npm run typecheck` checks
  it against the built library. Mark a block that is not a whole module as ` ```tsx partial `.
- Cloudflare Pages builds the site from `main`, with `npm run build` and the output in `packages/docs/dist/client`.

## Code Style

### Formatting (Oxfmt)

- Single quotes, no semicolons
- 2-space indentation (no tabs)
- 100 character line width
- Trailing commas: `es5`
- Always use parentheses in arrow functions: `(x) => x`
- Configuration: `.oxfmtrc.json`

### Imports

1. External/framework imports first, then internal imports
2. Use path aliases: `query:index`, `query/react:context`, `query/react:hooks/useQuery`
3. Use inline `type` keyword for type imports:
   ```typescript
   import { type Options } from 'query:index'
   ```
4. Multi-line imports with trailing comma:
   ```typescript
   import { type Caches, type CacheType, type ItemsCacheItem } from 'query:cache'
   ```

### TypeScript

- Strict mode enabled with `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`
- Use `interface` for object shapes, `type` for unions and function signatures
- Use `readonly` on interface properties
- Generic type parameters with defaults: `<T = unknown>`
- Explicit type assertions when needed: `as T`

### Naming Conventions

| Element            | Convention                    | Example                               |
| ------------------ | ----------------------------- | ------------------------------------- |
| Files (modules)    | camelCase                     | `useQuery.ts`, `cache.ts`             |
| Files (components) | PascalCase                    | `QueryProvider.tsx`                   |
| Test files         | `.test.ts`/`.test.tsx` suffix | `query.test.ts`                       |
| Functions          | camelCase                     | `createQuery`, `defaultFetcher`       |
| React hooks        | `use` prefix                  | `useQuery`, `useQueryActions`         |
| Types/Interfaces   | PascalCase                    | `Cache`, `Configuration`              |
| Function types     | `*Function` suffix            | `FetcherFunction`, `MutationFunction` |
| Props interfaces   | `*Props` suffix               | `QueryProviderProps`                  |

### Functions

- Use `function` declarations for named/exported functions (not arrow functions)
- Use arrow functions only for callbacks and inline functions
- Use `async/await` for async code

```typescript
// Correct - regular function for exports
export function createQuery(options?: Configuration): Query {
  // ...
}

// Correct - arrow for callbacks
events.addEventListener(`${event}:${key}`, listener)
```

### Exports

- **Named exports only** - never use default exports
- Use barrel files (`index.ts`) for re-exports
- Factory pattern for main API: `createQuery()` returns object with methods

### Error Handling

- Simple `throw new Error('message')` for errors
- Try-catch with event emission pattern for async operations
- Explicit empty catch `catch(() => {})` when intentionally silencing errors

### Comments

- JSDoc-style block comments for function documentation
- Inline comments for explaining specific logic
- Document interface properties with JSDoc

```typescript
/**
 * Subscribes to a given keyed event.
 */
function subscribe<T = unknown>(...) {
  // For the refetching event, we want to immediately return...
}
```

## Testing

- Test framework: Vitest with happy-dom environment
- Use `describe.concurrent()` for parallel test execution
- Destructure `expect` from test context: `it('...', async ({ expect }) => { ... })`
- React tests use `act()` and `createRoot`

```typescript
import { describe, it, vi } from 'vitest'

describe.concurrent('feature', function () {
  it('does something', async ({ expect }) => {
    // test code
    expect(result).toBe(expected)
  })
})
```

## OxLint

- Configuration: `.oxlintrc.json`
- React plugin enabled with hooks rules
- Vitest plugin enabled for test files
- TypeScript plugin enabled
- `react-in-jsx-scope` rule disabled (using new JSX transform)
- Use `// oxlint-disable-next-line` to disable rules inline

## React Compiler

This project uses [React Compiler](https://react.dev/learn/react-compiler) (`babel-plugin-react-compiler` v1.0.0+) to automatically optimize React components at build time.

### Build Configuration

- Runs via `@rolldown/plugin-babel` with `reactCompilerPreset()` exported from `@vitejs/plugin-react`
- Applied only to `src/react/**/*.tsx` files
- Plugin order in `vite.config.ts`: `react()` (JSX transform) then `babel()` (compiler) — this is the [officially recommended order](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#react-compiler)
- Peer dependencies: `@babel/core`, `@rolldown/plugin-babel`, `babel-plugin-react-compiler`

### Rules for React Code

- **Do NOT** use `useMemo`, `useCallback`, or `React.memo` — the compiler handles memoization automatically
- **Do NOT** mutate props, state, or values returned from hooks — the compiler assumes immutability
- All React code must strictly follow the [Rules of React](https://react.dev/reference/rules)
- `useEffectEvent` is used for stable event handler references that should not be listed as effect dependencies
- Prefer `function` declarations for components (not arrow functions assigned to variables)

## Commit Conventions

This project uses [Conventional Commits](https://www.conventionalcommits.org/) and git-cliff for automated changelog generation and version bumping.

- `feat`: new functionality (triggers minor bump)
- `fix`: bug fix in library code (triggers patch bump)
- `docs`: documentation changes
- `refactor`, `perf`, `style`, `test`: non-breaking improvements

**Important:** Use `chore` (not `fix` or `feat`) for CI, build, or tooling changes that don't affect the published library. For example, use `chore(ci): fix workflow` instead of `fix(ci): fix workflow`. Using `fix` or `feat` for CI-only changes will trigger an unnecessary version bump and release.

## CI/CD

The project uses a single GitHub Actions workflow (`main.yml`) with two jobs:

1. **check**: format check, lint, tests, build, type check
2. **release**: version bump, changelog, npm publish, GitHub Release (only on push to main)

Only commits that touch `packages/query` can release, and only `feat`, `fix`, `perf`, `refactor`, `revert` or a
breaking change. `cliff.toml` holds these rules. The site never releases.

npm trusts the workflow through OIDC, so there is no token. It matches the repository and the file name, so renaming
`main.yml` breaks publishing until it is set again on npm. The job publishes before it pushes the tag: when npm
refuses, nothing has changed and it can run again.

## Environment

- Node.js 26.12.1+ (see `.nvmrc`)
- npm 11+ (package manager)
- TypeScript version: see `package.json` (currently ~6.0.3)
- React 19.2+ (peer dependency)

Declaration tooling still requires TypeScript 6's JavaScript compiler API, and its
Volar dependencies declare a TypeScript `<7` peer requirement. Keep TypeScript 6
until that toolchain supports TypeScript 7 without invalid peer dependencies.

Vitest's global mock clearing is disabled because concurrent tests own independent
mocks. React test fixtures intentionally expose hook results to assertions, so
`react/globals` and `react/immutability` are disabled only for `.test.tsx` files;
production React code retains both rules.

## Library API Guidance

When changing library behavior or writing consumer examples, read `skills/lambda-query/SKILL.md` and its relevant core, React, or testing reference. These cover request ownership, serialized mutations, explicit broadcast isolation, and fresh Suspense resource lifetimes.
