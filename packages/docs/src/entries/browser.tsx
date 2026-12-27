import { startTransition, type ReactNode } from 'react'
import { createFromFetch } from '@vitejs/plugin-rsc/browser'
import { hydrateRoot } from 'react-dom/client'

declare global {
  interface Window {
    /**
     * Address of the payload of this page, written into the HTML. The
     * 404 page appears under any address, so it cannot be derived.
     */
    readonly payloadPath: string
  }
}

/**
 * Loads the payload of the current page.
 */
function loadPage() {
  return createFromFetch<ReactNode>(fetch(window.payloadPath))
}

const root = hydrateRoot(document, await loadPage())

if (import.meta.hot) {
  import.meta.hot.on('rsc:update', async function () {
    const page = await loadPage()

    startTransition(function () {
      root.render(page)
    })
  })
}
