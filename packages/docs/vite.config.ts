import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import rsc from '@vitejs/plugin-rsc'
import remarkGfm from 'remark-gfm'
import { defineConfig, type Plugin } from 'vite'

const source = fileURLToPath(new URL('./src', import.meta.url))

/**
 * The part of a syntax tree that `nameFiles` reads.
 */
interface TreeNode {
  tagName?: string
  data?: { meta?: string | null }
  properties?: Record<string, unknown>
  children?: TreeNode[]
}

/**
 * Passes the name after the language of a code block, as in
 * ` ```tsx App.tsx `, to the component that shows it.
 */
function nameFiles() {
  return function visit(node: TreeNode) {
    if (node.tagName === 'code' && node.data?.meta) {
      node.properties = { ...node.properties, title: node.data.meta }
    }

    node.children?.forEach(visit)
  }
}

/**
 * Compiles the guides. An import with `?raw` gets the text of a guide
 * instead, which the search, the contents and `llms.txt` read.
 */
function guides(): Plugin {
  const { transform, ...plugin } = mdx({ remarkPlugins: [remarkGfm], rehypePlugins: [nameFiles] })

  return {
    ...plugin,
    enforce: 'pre',
    transform(code, id) {
      return id.endsWith('?raw') ? undefined : transform.call(this, code, id)
    },
  } as Plugin
}

/**
 * Writes every page to a static file once all environments are built,
 * so the site can be hosted without a server.
 */
function prerender(): Plugin {
  return {
    name: 'docs:prerender',
    buildApp: {
      order: 'post',
      async handler({ environments }) {
        const { client, rsc } = environments
        const entry = resolve(rsc.config.root, rsc.config.build.outDir, 'index.js')
        const output = resolve(client.config.root, client.config.build.outDir)
        const { renderFiles }: typeof import('./src/entries/server') = await import(
          pathToFileURL(entry).href
        )

        for await (const { path, body } of renderFiles()) {
          const file = join(output, path)

          await mkdir(dirname(file), { recursive: true })
          await writeFile(file, body)
        }
      },
    },
  }
}

export default defineConfig({
  resolve: {
    alias: [{ find: /^docs:(.*)/, replacement: `${source}/$1` }],
  },
  plugins: [
    guides(),
    rsc({
      entries: {
        rsc: './src/entries/server.tsx',
        ssr: './src/entries/html.tsx',
        client: './src/entries/browser.tsx',
      },
    }),
    react(),
    prerender(),
  ],
  build: {
    // The default rewrites `light-dark()`, which breaks a forced theme.
    cssTarget: 'esnext',
  },
})
