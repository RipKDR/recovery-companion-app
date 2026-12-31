import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { isStepData } from './src/components/steps/types.ts'
import { defineConfig } from 'vite'
import path from 'node:path'
import { countries, danger, firstWords, nextPerson, telHref } from './src/components/emergency/support-lines.ts'

// Only question IDs are needed for progress. Don't fetch and parse all twelve books to show Home.
const questions = Array.from({ length: 12 }, (_, i) => {
  const step: unknown = JSON.parse(readFileSync(new URL(`./public/content/steps/${i + 1}.json`, import.meta.url), 'utf8'))
  if (!isStepData(step) || !step.questions.length) throw new Error(`Invalid step ${i + 1}`)
  const ids = step.questions.map((question) => question.id)
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate question in step ${i + 1}`)
  return ids
})

// Only the offline beta: prevent WebView requests to third-party directories as well as our API.
// Opt-in Google Drive requests run in the native plugin, outside the web view.
let isolated = false
function betaPage(html: string) {
  if (!isolated) return html
  const head = '<head>'
  if (!html.includes(head)) throw new Error('Cannot isolate the beta page')
  return html.replace(head, `${head}\n    <meta http-equiv="Content-Security-Policy" content="connect-src 'self'">`)
}

export default defineConfig({
  define: { __STEP_QUESTIONS__: JSON.stringify(questions) },
  plugins: [
    react(),
    {
      name: 'first-contact',
      configResolved({ env }) { isolated = env.VITE_API_BASE === 'https://beta.invalid' },
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Trusted, checked-in public data only. Keep CSS downloading without blocking the first paint.
          const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
          const links = countries.flatMap(({ name, lines }) => lines.map((line) => {
            if (!/^[0-9 ]+$/.test(line.number)) throw new Error('Invalid public phone number')
            return `<a href="${telHref(line)}">${text(`${name} · ${line.name}`)}<strong>${line.number}</strong>${text(line.detail)}</a>`
          }))
          return betaPage(html)
            .replace('<!--support-lines-->', links.join(''))
            .replace('<!--first-words-->', text(firstWords))
            .replace('<!--next-person-->', text(nextPerson))
            .replace('<!--danger-->', text(danger))
            .replace('<link rel="stylesheet"', '<link rel="stylesheet" media="print" data-app-style')
        },
      },
    },
    {
      // The voice link page: its own neutral HTML (leave.html) with the app's built files. Not a second build input,
      // which would change how index.html loads them.
      name: 'leave-page',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir) throw new Error('Missing output directory')
        const built = readFileSync(path.join(dir, 'index.html'), 'utf8')
        const tags = built.match(/<script type="module"[^>]*><\/script>|<link rel="(?:stylesheet|modulepreload)"[^>]*>/g)
        const source = readFileSync(new URL('./leave.html', import.meta.url), 'utf8')
        const entry = '<script type="module" src="/src/main.tsx"></script>'
        if (!tags || !source.includes(entry)) throw new Error('Could not build the voice link page')
        writeFileSync(path.join(dir, 'leave.html'), betaPage(source).replace(entry, '').replace('</head>', `${tags.join('')}</head>`))
      },
    },
    {
      name: 'offline-shell',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir) throw new Error('Missing output directory')
        const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
          .map((file) => file.replaceAll('\\', '/'))
          .filter((file) => /^(index\.html|assets\/[^/]+\.(js|css|woff2)|content\/.+\.json|manifest\.webmanifest|(?:favicon|companion-(?:180|192|512))\.png|privacy\.html)$/.test(file))
          .sort()
        const worker = readFileSync(new URL('./scripts/offline-worker.js', import.meta.url), 'utf8')
        const hash = createHash('sha256').update(worker)
        for (const file of files) hash.update(file).update(readFileSync(path.join(dir, file)))
        const config = { files: files.map((file) => `/${file}`), version: hash.digest('hex') }
        writeFileSync(path.join(dir, 'sw.js'), `self.shell = ${JSON.stringify(config)}\n${worker}`)
      },
    },
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})