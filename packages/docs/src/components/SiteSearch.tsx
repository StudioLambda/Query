import { CommandPalette } from '@studiolambda/design'
import { groups } from 'docs:guides'

/**
 * The `id` of the search, for the buttons that open it.
 */
export const searchId = 'search'

/**
 * Every guide and its parts. The names in code are keywords, so an
 * export of the library finds the guides that use it.
 */
const commands = groups.map(({ title, guides }) => ({
  title,
  commands: guides.flatMap(({ title, path, text, headings }) => [
    {
      label: title,
      keywords: [...new Set(text.match(/\b[a-z]+[A-Z]\w+/g))].join(' '),
      href: path,
    },
    ...headings.map(({ id, text }) => ({ label: text, hint: title, href: `${path}#${id}` })),
  ]),
}))

/**
 * Renders the search of the site, which opens from the bar or with the
 * keyboard. Put it once in the page, after the content.
 */
export function SiteSearch() {
  return (
    <CommandPalette
      id={searchId}
      title="Search"
      searchLabel="Search the guides"
      emptyLabel="Nothing has that name"
      shortcut="k"
      groups={commands}
    />
  )
}
