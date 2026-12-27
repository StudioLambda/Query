/**
 * What this site is about, used by everything around the pages.
 */
export const site = {
  name: 'λ Query',
  tagline: 'Shared async data for React',
  description:
    'A small cache for async data. Components that need the same thing share one request, and React shows the result with Suspense.',
  url: 'https://query.xn--wxa.studio',
  source: 'https://github.com/StudioLambda/Query',
  package: 'https://www.npmjs.com/package/@studiolambda/query',
  sibling: { name: 'λ Router', url: 'https://router.xn--wxa.studio' },
}

/**
 * The guides by subject, by the name of their file, in reading order.
 */
export const order = [
  { title: 'Start', names: ['getting-started', 'keys', 'fetching', 'mutations'] },
  { title: 'React', names: ['react', 'transitions', 'prefetching', 'server-rendering'] },
  { title: 'In depth', names: ['cache', 'errors', 'events', 'tabs', 'testing'] },
  { title: 'Reference', names: ['core-reference', 'react-reference'] },
]
