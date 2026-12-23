import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'
import { danger, firstWords, lines, nextPerson } from './src/components/emergency/support-lines.ts'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'first-contact',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Trusted, checked-in public data only. Keep CSS downloading without blocking the first paint.
          const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
          const links = lines.map(([label, number]) => {
            if (!/^[0-9 ]+$/.test(number)) throw new Error('Invalid public phone number')
            return `<a href="tel:${number.replaceAll(' ', '')}">${text(label)}<strong>${number}</strong></a>`
          })
          return html
            .replace('<!--support-lines-->', links.join(''))
            .replace('<!--first-words-->', text(firstWords))
            .replace('<!--next-person-->', text(nextPerson))
            .replace('<!--danger-->', text(danger))
            .replace('<link rel="stylesheet"', '<link rel="stylesheet" media="print" data-app-style')
        },
      },
    },
    {
      name: 'offline-shell',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir) throw new Error('Missing output directory')
        const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
          .map((file) => file.replaceAll('\\', '/'))
          .filter((file) => /^(index\.html|assets\/[^/]+\.(js|css|woff2)|content\/.+\.json|manifest\.webmanifest|favicon\.png)$/.test(file))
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
