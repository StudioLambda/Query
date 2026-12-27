/**
 * Builds the `id` of a heading from its text.
 *
 * @param text - Text of the heading.
 * @returns The words in lower case, joined with dashes.
 *
 * @example
 * toSlug('When a request fails') // 'when-a-request-fails'
 */
export function toSlug(text: string) {
  return text
    .toLowerCase()
    .replaceAll(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replaceAll(/^-|-$/g, '')
}
