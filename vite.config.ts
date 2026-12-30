import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Only files from this website may load. */
const POLICY = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' data:",
  "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "form-action 'self'", "base-uri 'none'",
].join('; ')

const securityPolicy = (): Plugin => ({
  name: 'security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
  ],
})

/** Writes sw.js with the list of built files. Its cache name changes whenever any file does. */
const offline = (): Plugin => {
  let folder = 'dist'
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { folder = config.build.outDir },
    closeBundle() {
      const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(file))
      const worker = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(files.map((file) => './' + file.slice(folder.length + 1).replaceAll('\\', '/'))))
      writeFileSync(join(folder, 'sw.js'), worker)
    },
  }
}

export default defineConfig({
  // Relative paths, so the page works from any folder of a website
  base: './',
  plugins: [securityPolicy(), offline()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
