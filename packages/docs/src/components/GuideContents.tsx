import { TableOfContents } from '@studiolambda/design'
import { type Guide } from 'docs:guides'

/**
 * Props for the GuideContents component.
 */
export interface GuideContentsProps {
  /**
   * The guide on the page.
   */
  readonly guide: Guide
}

/**
 * Renders the parts of a guide at its side, and marks the one in view. On
 * a small screen it would end up below the guide, so it is not there.
 *
 * @param props - The guide.
 */
export function GuideContents({ guide }: GuideContentsProps) {
  return (
    <div className="contents">
      <TableOfContents
        label="On this page"
        headings={guide.headings.filter(({ depth }) => depth === 2)}
      />
    </div>
  )
}
