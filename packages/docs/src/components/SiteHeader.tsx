import { Search } from 'lucide-react'
import { Button, Header, NavigationLink } from '@studiolambda/design'
import { ShortcutKey } from 'docs:components/ShortcutKey'
import { searchId } from 'docs:components/SiteSearch'
import { groups } from 'docs:guides'
import { site } from 'docs:site'

/**
 * Props for the SiteHeader component.
 */
export interface SiteHeaderProps {
  /**
   * Path of the page being shown.
   */
  readonly path: string
}

/**
 * Renders the bar of the site: the guides, the reference, the code, and
 * the button that opens the search.
 *
 * @param props - The path of the page.
 */
export function SiteHeader({ path }: SiteHeaderProps) {
  const reference = groups.find(({ title }) => title === 'Reference')?.guides ?? []
  const isReference = reference.some((guide) => guide.path === path)
  const isGuide = path.startsWith('/guides/') && !isReference

  return (
    <Header
      size="large"
      width="app"
      menu="Menu"
      brand={<a href="/">{site.name}</a>}
      actions={
        <Button command="show-modal" commandFor={searchId} aria-label="Search">
          <Search size={18} />
          <span className="search-word">Search</span>
          <ShortcutKey className="search-key" />
        </Button>
      }>
      <NavigationLink
        href="/guides/getting-started/"
        aria-current={isGuide ? 'location' : undefined}>
        Guides
      </NavigationLink>
      <NavigationLink href={reference[0]?.path} aria-current={isReference ? 'location' : undefined}>
        Reference
      </NavigationLink>
      <NavigationLink href={site.source}>GitHub</NavigationLink>
    </Header>
  )
}
