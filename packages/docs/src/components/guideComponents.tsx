import { type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { Code } from 'docs:components/Code'
import { toSlug } from 'docs:toSlug'

/**
 * Joins the text inside some content, such as a heading with code in it.
 */
function getText(content: ReactNode): string {
  if (Array.isArray(content)) {
    return content.map(getText).join('')
  }

  if (typeof content === 'object' && content !== null && 'props' in content) {
    return getText((content as ReactElement<{ children?: ReactNode }>).props.children)
  }

  return typeof content === 'string' ? content : ''
}

/**
 * Renders a fenced block of a guide as highlighted code.
 */
function GuideCode({ children }: ComponentProps<'pre'>) {
  const {
    className,
    title,
    children: code,
  } = (children as ReactElement<ComponentProps<'code'>>).props
  const language = className?.replace('language-', '')
  // A partial block only tells the type check to skip it.
  const file = title === 'partial' ? undefined : title

  switch (language) {
    case 'bash':
      return <Code file={file ?? 'Terminal'} code={getText(code)} language="bash" />
    case 'ts':
    case 'tsx':
      return <Code file={file ?? 'TypeScript'} code={getText(code)} />
    default:
      return <Code file={file ?? 'Text'} code={getText(code)} language="text" />
  }
}

/**
 * What the Markdown of a guide becomes. Prose styles everything else.
 */
export const guideComponents = {
  pre: GuideCode,
  h2: ({ children }: ComponentProps<'h2'>) => <h2 id={toSlug(getText(children))}>{children}</h2>,
  h3: ({ children }: ComponentProps<'h3'>) => <h3 id={toSlug(getText(children))}>{children}</h3>,
}
