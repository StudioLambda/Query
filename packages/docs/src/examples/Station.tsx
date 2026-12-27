import { Suspense } from 'react'
import { useQuery } from '@studiolambda/query/react'

interface Station {
  readonly name: string
  readonly bikes: number
}

function Bikes({ id }: { readonly id: string }) {
  const { data } = useQuery<Station>(`/api/stations/${id}`)

  return (
    <p>
      {data.bikes} bikes at {data.name}
    </p>
  )
}

export function StationPage() {
  return (
    <Suspense fallback={<p>Looking…</p>}>
      <Bikes id="7" />
    </Suspense>
  )
}
