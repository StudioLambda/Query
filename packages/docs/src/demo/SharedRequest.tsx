'use client'

import { Suspense, useEffect, useState } from 'react'
import {
  AnimatedNumber,
  Box,
  Button,
  DescriptionItem,
  DescriptionList,
  Grid,
  Heading,
  Item,
  Skeleton,
  Stack,
  Text,
} from '@studiolambda/design'
import { QueryProvider, useQuery } from '@studiolambda/query/react'
import { query, stationKey, takeBike } from './stations'

/**
 * Where the same number shows in the imagined app.
 */
const places = ['Map', 'Station page', 'Watch', 'Lock screen']

/**
 * Something that happened to the key.
 */
interface Entry {
  readonly id: number
  readonly title: string
  readonly description: string
}

/**
 * Shows the bikes that are left. Each one asks for them on its own.
 */
function Reader({ place }: { readonly place: string }) {
  const { data } = useQuery<number>(stationKey)

  return (
    <DescriptionList variant="stats">
      <DescriptionItem term={place} description="bikes left">
        <AnimatedNumber value={data} />
      </DescriptionItem>
    </DescriptionList>
  )
}

/**
 * Follows the events of the key: how many requests there were, and the
 * last things that happened.
 */
function useHistory() {
  const [requests, setRequests] = useState(0)
  const [entries, setEntries] = useState<readonly Entry[]>([])

  useEffect(function () {
    let count = 0
    let id = 0
    let last: unknown

    function add(title: string, description: string) {
      id += 1

      const entry = { id, title, description }

      setEntries((entries) => [entry, ...entries].slice(0, 4))
    }

    const stops = [
      query.subscribe(stationKey, 'refetching', function ({ detail }) {
        // Told again to every listener when a new one arrives during a request.
        if (detail === last) {
          return
        }

        last = detail
        count += 1
        setRequests(count)
        add(`Request ${count}`, 'refetching')
      }),
      query.subscribe<number>(stationKey, 'resolved', function ({ detail }) {
        add(`The server says ${detail}`, 'resolved')
      }),
      query.subscribe<number>(stationKey, 'mutated', function ({ detail }) {
        add(`You wrote ${detail}`, 'mutated')
      }),
    ]

    return () => stops.forEach((stop) => stop())
  }, [])

  return { requests, entries }
}

/**
 * Renders the library at work: several components that read the same key,
 * the requests that it took, and a write that reaches all of them.
 */
export function SharedRequest() {
  const [count, setCount] = useState(3)
  const { requests, entries } = useHistory()

  return (
    <QueryProvider query={query}>
      <Box surface="card">
        <Grid columns={{ base: 1, wide: '3:2' }} gap="huge">
          <Stack gap="large" justify="between">
            <Grid columns={2} gap={{ base: 'small', medium: 'medium' }}>
              {places.slice(0, count).map((place) => (
                <Box key={place} surface="float" padding={{ base: 'medium', medium: 'large' }}>
                  <Suspense fallback={<Skeleton className="reader" />}>
                    <Reader place={place} />
                  </Suspense>
                </Box>
              ))}
            </Grid>
            <Stack direction="row" gap="small" wrap>
              <Button variant="solid" onClick={() => void takeBike()}>
                Take a bike
              </Button>
              <Button
                onClick={() =>
                  void query.query(stationKey, { fresh: true }).catch(() => undefined)
                }>
                Ask the server
              </Button>
              <Button
                variant="bare"
                disabled={count === places.length}
                onClick={() => setCount(count + 1)}>
                Add a reader
              </Button>
            </Stack>
          </Stack>
          <Stack gap="large">
            <DescriptionList variant="stats">
              <DescriptionItem term="Readers">
                <AnimatedNumber value={count} />
              </DescriptionItem>
              <DescriptionItem term="Requests">
                <AnimatedNumber value={requests} />
              </DescriptionItem>
            </DescriptionList>
            <Stack gap="small" className="history">
              <Heading level={3} size="body">
                Events of the key
              </Heading>
              {entries.map(({ id, title, description }) => (
                <Item
                  key={id}
                  size="small"
                  title={title}
                  actions={<code>{description}</code>}
                  flush
                />
              ))}
            </Stack>
            <Text size="caption" tone="soft">
              The cache is real. The server is pretend, and takes 900 ms.
            </Text>
          </Stack>
        </Grid>
      </Box>
    </QueryProvider>
  )
}
