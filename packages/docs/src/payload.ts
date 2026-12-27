/**
 * File name of the React Server Components payload of a page. It sits
 * next to the `index.html` of that page.
 */
const file = 'index.rsc'

/**
 * Builds the address of the payload that belongs to a page.
 *
 * @param path - Path of the page, with a trailing slash.
 * @returns The path of its payload.
 *
 * @example
 * toPayloadPath('/guides/keys/') // '/guides/keys/index.rsc'
 */
export function toPayloadPath(path: string) {
  return `${path}${file}`
}

/**
 * Splits a requested path into the page it is about and whether it asks
 * for the payload or for the HTML.
 *
 * @param path - Path of the request.
 * @returns The page path, always with a trailing slash.
 *
 * @example
 * parsePath('/guides/keys') // { path: '/guides/keys/', isPayload: false }
 */
export function parsePath(path: string) {
  if (path.endsWith(`/${file}`)) {
    return { path: path.slice(0, -file.length), isPayload: true }
  }

  return { path: path.endsWith('/') ? path : `${path}/`, isPayload: false }
}
