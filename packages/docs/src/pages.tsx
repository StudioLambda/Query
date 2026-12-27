import { type ComponentType, type ReactNode } from 'react'
import { GuideContents } from 'docs:components/GuideContents'
import { GuidesSidebar } from 'docs:components/GuidesSidebar'
import { guides, type Guide } from 'docs:guides'
import { GuidePage } from 'docs:pages/GuidePage'
import { HomePage } from 'docs:pages/HomePage'
import { NotFoundPage } from 'docs:pages/NotFoundPage'
import { site } from 'docs:site'

/**
 * A page of the site.
 */
export interface Page {
  /**
   * Where the page lives. Starts and ends with a slash.
   */
  readonly path: string

  /**
   * Name shown in the browser tab.
   */
  readonly title: string

  /**
   * What search engines and shared links show.
   */
  readonly description: string

  /**
   * Server component that renders the content of the page.
   */
  readonly Content: ComponentType

  /**
   * The navigation beside the page. Defaults to none.
   */
  readonly sidebar?: ReactNode

  /**
   * What goes with the page, on its other side. Defaults to none.
   */
  readonly aside?: ReactNode
}

/**
 * Builds the page of a guide.
 */
function toGuidePage(guide: Guide): Page {
  const { path, title, description } = guide

  return {
    path,
    title: `${title} · ${site.name}`,
    description,
    Content: () => <GuidePage guide={guide} />,
    sidebar: <GuidesSidebar path={path} />,
    aside: <GuideContents guide={guide} />,
  }
}

/**
 * Every page, except the one for a wrong address.
 */
export const pages: readonly Page[] = [
  {
    path: '/',
    title: `${site.name} · ${site.tagline}`,
    description: site.description,
    Content: HomePage,
  },
  ...guides.map(toGuidePage),
]

/**
 * Shown when no page matches. Hosts serve its file, `404.html`.
 */
export const notFound: Page = {
  path: '/404/',
  title: `Not found · ${site.name}`,
  description: site.description,
  Content: NotFoundPage,
}

/**
 * Finds the page of an address.
 *
 * @param path - Path with a trailing slash.
 * @returns The page, or the one that says there is none.
 */
export function findPage(path: string) {
  return pages.find((page) => page.path === path) ?? notFound
}
