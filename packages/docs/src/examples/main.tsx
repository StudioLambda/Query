import { createRoot } from 'react-dom/client'
import { createQuery } from '@studiolambda/query'
import { QueryProvider } from '@studiolambda/query/react'
import { StationPage } from './Station'

const query = createQuery()
const root = createRoot(document.getElementById('root')!)

root.render(
  <QueryProvider query={query}>
    <StationPage />
  </QueryProvider>
)
