import { createCssVariablesTheme, createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import bash from 'shiki/langs/bash.mjs'
import tsx from 'shiki/langs/tsx.mjs'
import { CodeBlock } from '@studiolambda/design'

const highlighter = createHighlighterCore({
  themes: [createCssVariablesTheme()],
  langs: [tsx, bash],
  engine: createJavaScriptRegexEngine(),
})

/**
 * Props for the Code component.
 */
export interface CodeProps {
  /**
   * Name of the file, or what the code is.
   */
  readonly file: string

  /**
   * The code to show.
   */
  readonly code: string

  /**
   * Its language. Defaults to `tsx`, which also reads TypeScript.
   */
  readonly language?: 'tsx' | 'bash' | 'text'
}

/**
 * Renders highlighted code with a button to copy it. The highlighting
 * happens on the server, so the browser only gets the result.
 *
 * @param props - The code to show, its file and its language.
 */
export async function Code({ file, code, language = 'tsx' }: CodeProps) {
  const { codeToHtml } = await highlighter
  const html = codeToHtml(code.trim(), { lang: language, theme: 'css-variables' })
  // CodeBlock brings its own elements around the lines.
  const lines = html.replace(/^<pre[^>]*><code>|<\/code><\/pre>$/g, '')

  return (
    <CodeBlock label={file} className="code">
      {/* The code comes from this repository, so the HTML is safe. */}
      <span dangerouslySetInnerHTML={{ __html: lines }} />
    </CodeBlock>
  )
}
