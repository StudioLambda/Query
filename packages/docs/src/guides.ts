import { type ComponentType } from 'react'
import { type MDXProps } from 'mdx/types'
import { order } from 'docs:site'
import { toSlug } from 'docs:toSlug'

/**
 * What a guide exports, beside its content.
 */
interface GuideModule {
  readonly default: ComponentType<MDXProps>
  readonly title: string
  readonly description: string
}

/**
 * A part of a guide.
 */
export interface GuideHeading {
  readonly id: string
  readonly text: string
  readonly depth: number
}

/**
 * A guide, ready to show.
 */
export interface Guide {
  /**
   * Name of its file, without the extension.
   */
  readonly name: string

  /**
   * Where it lives. Starts and ends with a slash.
   */
  readonly path: string
  readonly title: string
  readonly description: string
  readonly Content: ComponentType<MDXProps>
  readonly headings: readonly GuideHeading[]

  /**
   * The Markdown of the guide, without its exports.
   */
  readonly text: string
}

const modules = import.meta.glob<GuideModule>('./guides/*.mdx', { eager: true })
const texts = import.meta.glob<string>('./guides/*.mdx', {
  eager: true,
  query: '?raw',
  import: 'default',
})

/**
 * Finds the headings of a guide in its Markdown.
 */
function getHeadings(text: string): GuideHeading[] {
  const prose = text.replaceAll(/^```[\s\S]*?^```/gm, '')

  return [...prose.matchAll(/^(##+) (.+)$/gm)].map(function ([, marks = '', title = '']) {
    const heading = title.replaceAll('`', '')

    return { id: toSlug(heading), text: heading, depth: marks.length }
  })
}

/**
 * Loads a guide by the name of its file.
 */
function getGuide(name: string): Guide {
  const module = modules[`./guides/${name}.mdx`]
  const raw = texts[`./guides/${name}.mdx`]

  if (module === undefined || raw === undefined) {
    throw new Error(`There is no guide named ${name}`)
  }

  const { title, description, default: Content } = module
  const text = raw.replaceAll(/^(export const (title|description) =[\s\S]*?'\n)/gm, '').trim()

  return {
    name,
    path: `/guides/${name}/`,
    title,
    description,
    Content,
    headings: getHeadings(text),
    text,
  }
}

/**
 * The guides by subject, in the order of the sidebar.
 */
export const groups = order.map(({ title, names }) => ({ title, guides: names.map(getGuide) }))

/**
 * Every guide, in the order they are read.
 */
export const guides = groups.flatMap(({ guides }) => guides)
