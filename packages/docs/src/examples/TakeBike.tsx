import { useQueryActions } from '@studiolambda/query/react'

export function TakeBike({ id }: { readonly id: string }) {
  const { mutate, refetch } = useQueryActions<number>(`/api/stations/${id}/bikes`)

  async function take() {
    // Every reader shows one bike less, and trusts it for ten seconds.
    await mutate((bikes = 0) => bikes - 1, { expiration: () => 10_000 })

    try {
      await fetch(`/api/stations/${id}/take`, { method: 'POST' })
    } finally {
      // Whether it worked or not, end with what the server says.
      await refetch({ fresh: true })
    }
  }

  return <button onClick={() => void take().catch(console.error)}>Take a bike</button>
}
