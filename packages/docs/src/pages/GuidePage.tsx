import { Grid, Heading, Item, Link, Prose, Stack, Text } from '@studiolambda/design'
import { guideComponents } from 'docs:components/guideComponents'
import { guides, type Guide } from 'docs:guides'
import { site } from 'docs:site'

/**
 * Props for the GuidePage component.
 */
export interface GuidePageProps {
  /**
   * The guide to show.
   */
  readonly guide: Guide
}

/**
 * Renders a guide, and the ways to the one before and the one after.
 *
 * @param props - The guide.
 */
export function GuidePage({ guide }: GuidePageProps) {
  const { name, title, description, Content } = guide
  const index = guides.indexOf(guide)
  const previous = guides[index - 1]
  const next = guides[index + 1]

  return (
    <Stack as="section" gap="huge" className="guide">
      <Stack gap="medium">
        <Heading level={1} size="title">
          {title}
        </Heading>
        <Text tone="soft">{description}</Text>
      </Stack>
      <Prose>
        <Content components={guideComponents} />
      </Prose>
      <Grid columns={{ base: 1, medium: 2 }} gap="medium">
        {previous !== undefined && (
          <Item title={previous.title} description="Previous" href={previous.path} flush />
        )}
        {next !== undefined && (
          <Item title={next.title} description="Next" href={next.path} flush />
        )}
      </Grid>
      <Text size="small" tone="soft">
        Something wrong or missing?{' '}
        <Link href={`${site.source}/edit/main/packages/docs/src/guides/${name}.mdx`}>
          Edit this page on GitHub
        </Link>
      </Text>
    </Stack>
  )
}
