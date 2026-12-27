import { createQuery } from '@studiolambda/query'

/**
 * The key that every reader of the demo shares.
 */
export const stationKey = '/api/stations/7'

/**
 * The bikes at the station, as its server knows them.
 */
let bikes = 8

/**
 * Bikes that come and go between two requests, so that a new answer shows.
 */
const changes = [0, 3, -2, 4, -3, 1]
let requests = 0

/**
 * Takes the place of a server, which needs 900 ms to answer. The first
 * answer is always the same, as the page is rendered ahead of time.
 */
async function answer() {
  await new Promise((resolve) => setTimeout(resolve, 900))

  bikes = Math.max(1, bikes + (changes[requests % changes.length] ?? 0))
  requests += 1

  return bikes
}

/**
 * The cache of the demo. An answer stays fresh for six seconds.
 */
export const query = createQuery({ fetcher: answer, expiration: () => 6000 })

/**
 * Takes a bike. The readers show it at once.
 */
export function takeBike() {
  bikes = Math.max(0, bikes - 1)

  return query.mutate<number>(stationKey, (count = 0) => Math.max(0, count - 1), {
    expiration: () => 6000,
  })
}
