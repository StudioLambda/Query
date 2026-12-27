/**
 * Checks the types of every example in the guides against the built
 * library. A block with a file name, such as ` ```tsx App.tsx `, becomes
 * that file, so the examples of a guide can import each other.
 *
 * Mark a block that is not a whole module as `partial` to leave it out.
 */
import { spawnSync } from 'node:child_process'
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const output = join(root, '.examples')
const block = /^```(tsx?)(?: (.+))?\n([\s\S]*?)^```$/gm

let count = 0

rmSync(output, { recursive: true, force: true })

for (const guide of globSync('src/guides/*.mdx', { cwd: root })) {
  const folder = join(output, basename(guide, '.mdx'))
  const files = new Set<string>()

  mkdirSync(folder, { recursive: true })

  for (const [, language, name, code = ''] of readFileSync(join(root, guide), 'utf8').matchAll(
    block
  )) {
    if (name === 'partial') {
      continue
    }

    const file = name ?? `example-${files.size}.${language}`

    if (files.has(file)) {
      throw new Error(`${guide} has two examples named ${file}`)
    }

    files.add(file)
    count += 1
    // Without an import or export, its names would be global.
    writeFileSync(join(folder, file), `${code}\nexport {}\n`)
  }
}

writeFileSync(
  join(output, 'tsconfig.json'),
  JSON.stringify({
    extends: '../tsconfig.json',
    include: ['*/*'],
    exclude: [],
    compilerOptions: { noUnusedLocals: false, noUnusedParameters: false },
  })
)

const { status } = spawnSync('npx', ['tsc', '--project', output], { cwd: root, stdio: 'inherit' })

if (status !== 0) {
  process.exit(1)
}

console.log(`Checked ${count} examples.`)
