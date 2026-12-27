import { createQuery } from '@studiolambda/query'

const query = createQuery()
const key = '/api/stations/7/bikes'

setInterval(() => query.query(key).catch(console.error), 30_000)

for await (const { detail } of query.sequence<number>(key, 'resolved')) {
  document.title = `${detail} bikes`
}
