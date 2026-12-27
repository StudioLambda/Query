import { NavigationLink, Sidebar, SidebarGroup } from '@studiolambda/design'
import { groups } from 'docs:guides'

/**
 * Props for the GuidesSidebar component.
 */
export interface GuidesSidebarProps {
  /**
   * Path of the page being shown.
   */
  readonly path: string
}

/**
 * Renders the way through the guides, by subject.
 *
 * @param props - The path of the page.
 */
export function GuidesSidebar({ path }: GuidesSidebarProps) {
  return (
    <Sidebar label="Guides">
      {groups.map(({ title, guides }) => (
        <SidebarGroup key={title} label={title}>
          {guides.map((guide) => (
            <NavigationLink
              key={guide.path}
              href={guide.path}
              aria-current={guide.path === path ? 'page' : undefined}>
              {guide.title}
            </NavigationLink>
          ))}
        </SidebarGroup>
      ))}
    </Sidebar>
  )
}
