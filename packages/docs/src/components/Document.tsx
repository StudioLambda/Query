import '@studiolambda/design/styles.css'
import 'docs:styles/site.css'
import 'docs:styles/figures.css'
import 'docs:styles/recorder.css'
import { AppShell, Container, Link, Stack, Text } from '@studiolambda/design'
import { SiteHeader } from 'docs:components/SiteHeader'
import { SiteSearch } from 'docs:components/SiteSearch'
import { type Page } from 'docs:pages'
import { site } from 'docs:site'

/**
 * Props for the Document component.
 */
export interface DocumentProps {
  /**
   * The page to show.
   */
  readonly page: Page
}

/**
 * Renders the whole HTML document around a page. Links are plain, so
 * every navigation loads a new document.
 *
 * @param props - The page to show.
 */
export function Document({ page }: DocumentProps) {
  const { path, title, description, Content, sidebar, aside } = page

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0e0e0e" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <AppShell
          width="app"
          gap="huge"
          navbar={<SiteHeader path={path} />}
          sidebar={sidebar}
          aside={aside}
          footer={
            <Container size="app" className="footer">
              <Stack direction="row" gap="large" justify="between" wrap>
                <Text size="small" tone="soft">
                  MIT licensed, by <Link href="https://xn--wxa.studio">λ Studio</Link>
                </Text>
                <Stack direction="row" gap="large" wrap>
                  <Link variant="standalone" href={site.sibling.url}>
                    {site.sibling.name}
                  </Link>
                  <Link variant="standalone" href="https://design.xn--wxa.studio">
                    λ Design
                  </Link>
                  <Link variant="standalone" href={site.package}>
                    npm
                  </Link>
                </Stack>
              </Stack>
            </Container>
          }>
          <Content />
        </AppShell>
        <SiteSearch />
      </body>
    </html>
  )
}
