import { groups, guides } from 'docs:guides'
import { site } from 'docs:site'

/**
 * Lists the guides with their addresses, as in https://llmstxt.org.
 *
 * @returns The content of `llms.txt`.
 */
export function renderIndex() {
  const parts = groups.map(function ({ title, guides }) {
    const links = guides.map(
      ({ title, path, description }) => `- [${title}](${site.url}${path}): ${description}`
    )

    return `## ${title}\n\n${links.join('\n')}`
  })

  return `# ${site.name}\n\n> ${site.description}\n\n${parts.join('\n\n')}\n`
}

/**
 * Joins the text of every guide.
 *
 * @returns The content of `llms-full.txt`.
 */
export function renderText() {
  const texts = guides.map(({ title, text }) => `# ${title}\n\n${text}`)

  return `${texts.join('\n\n')}\n`
}
