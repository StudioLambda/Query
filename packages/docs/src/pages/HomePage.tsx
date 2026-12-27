import {
  Button,
  DescriptionItem,
  DescriptionList,
  Grid,
  Heading,
  Link,
  Section,
  Stack,
  Text,
} from '@studiolambda/design'
import { Code } from 'docs:components/Code'
import { SharedRequest } from 'docs:demo/SharedRequest'
import mainCode from 'docs:examples/main.tsx?raw'
import stationCode from 'docs:examples/Station.tsx?raw'
import takeBikeCode from 'docs:examples/TakeBike.tsx?raw'
import watchCode from 'docs:examples/watch.ts?raw'
import { groups } from 'docs:guides'

/**
 * Text beside its code, where there is room for both.
 */
const columns = { base: 1, wide: '2:3' } as const
const gap = { base: 'large', wide: 'huge' } as const

/**
 * Renders the way in: the library at work, what it does best with the
 * code for it, and every guide.
 */
export function HomePage() {
  return (
    <Stack gap="section">
      <Section
        level={1}
        titleSize="display"
        title="Ask once, show it everywhere"
        description="Query is a small cache for async data in React. Components read a key, the same key shares one request, and a write reaches all of them."
        gap="huge"
        actions={
          <Stack direction="row" gap="small" wrap>
            <Button size="large" variant="solid" href="/guides/getting-started/">
              Get started
            </Button>
            <Button size="large" href="/guides/core-reference/">
              Reference
            </Button>
          </Stack>
        }>
        <SharedRequest />
      </Section>

      <Grid as="section" columns={columns} gap={gap}>
        <Section
          title="Data is just a value"
          description={
            <>
              <code>useQuery</code> returns what you asked for, never <code>undefined</code> while
              it loads. Suspense shows the wait and an error boundary shows the failure, so the
              component only describes the result.
            </>
          }
          actions={<Button href="/guides/react/">Query in React</Button>}
        />
        <Code file="Station.tsx" code={stationCode} />
      </Grid>

      <Section
        title="You decide how old is too old"
        description="Every answer has a lifetime, two seconds unless you say otherwise. What happens after it is up to you, for the whole app or for one read."
        actions={<Button href="/guides/fetching/">Fetching and freshness</Button>}
        gap="huge">
        <DescriptionList>
          <DescriptionItem term="By default">
            The old answer shows at once and a new one replaces it when it arrives. A refresh never
            brings back the spinner.
          </DescriptionItem>
          <DescriptionItem
            term={
              <>
                With <code>stale: false</code>
              </>
            }>
            An answer past its lifetime is not shown. The reader waits for the new one.
          </DescriptionItem>
          <DescriptionItem
            term={
              <>
                With <code>fresh: true</code>
              </>
            }>
            The cache is skipped. A request that was under way is aborted, and a new one takes its
            place.
          </DescriptionItem>
        </DescriptionList>
      </Section>

      <Grid as="section" columns={columns} gap={gap}>
        <Section
          title="Writes stay in order"
          description="Show a change before the server confirms it. Writes to one key wait for each other, so each starts from the last value, and a slow answer from before a write can never undo it."
          actions={<Button href="/guides/mutations/">Changing data</Button>}
        />
        <Code file="TakeBike.tsx" code={takeBikeCode} />
      </Grid>

      <Grid as="section" columns={columns} gap={gap}>
        <Section
          title="It works without React"
          description="The core is plain TypeScript. Subscribe to a key, wait for its next answer, or loop over all of them, in the browser or on a server."
          actions={<Button href="/guides/events/">Events and streams</Button>}
        />
        <Code file="watch.ts" code={watchCode} />
      </Grid>

      <Section
        id="start"
        titleSize="title"
        title="Two steps to start"
        description="The core and the React part are each under 3 kB compressed, with no dependencies. React 19.2 or later is needed only for the second."
        gap="huge">
        <Stack gap="medium">
          <Code file="Terminal" code="npm install @studiolambda/query" language="bash" />
          <Code file="main.tsx" code={mainCode} />
        </Stack>
      </Section>

      <Section title="Every guide" gap="huge">
        <Grid columns={{ base: 1, medium: 2, wide: 4 }} gap="huge">
          {groups.map(({ title, guides }) => (
            <Stack key={title} gap="medium">
              <Heading level={3} size="body">
                {title}
              </Heading>
              <Stack as="ul" gap="small" className="index">
                {guides.map(({ path, title }) => (
                  <Text as="div" key={path}>
                    <Link variant="standalone" href={path}>
                      {title}
                    </Link>
                  </Text>
                ))}
              </Stack>
            </Stack>
          ))}
        </Grid>
      </Section>
    </Stack>
  )
}
