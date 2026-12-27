import { type ReactNode } from 'react'
import { createFromReadableStream, getClientEntryUrl } from '@vitejs/plugin-rsc/ssr'
import { renderToReadableStream } from 'react-dom/server.edge'

/**
 * Turns a payload into HTML. Resolves once everything that suspends has
 * settled, so the HTML is complete without JavaScript.
 *
 * @param payload - The React Server Components payload of the page.
 * @param payloadPath - Where the browser can load that same payload.
 * @returns The HTML stream.
 */
export async function renderHtml(payload: ReadableStream<Uint8Array>, payloadPath: string) {
  const root = await createFromReadableStream<ReactNode>(payload)
  const stream = await renderToReadableStream(root, {
    bootstrapScriptContent: `window.payloadPath=${JSON.stringify(payloadPath)}`,
    bootstrapModules: [getClientEntryUrl()],
  })

  await stream.allReady

  return stream
}
