import { createHash } from 'node:crypto'
import { defineConfig, loadEnv } from 'vite'
import { decideQuestion, parseQuestion } from './src/question-provider.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['JEV_', 'TYPESAFE_'])
  const key = env.JEV_API_KEY || env.TYPESAFE_API_KEY
  const choices = new Map()

  function attach(server) {
    server.middlewares.use('/api/question', async (request, response) => {
      const send = (status, body) => {
        response.writeHead(status, { 'Content-Type': 'application/json' })
        response.end(JSON.stringify(body))
      }
      if (request.method !== 'POST') return send(405, {})
      if (!key) return send(503, {})
      let body = ''
      try {
        for await (const chunk of request) {
          body += chunk
          if (body.length > 512) return send(413, {})
        }
        const query = parseQuestion(body)
        const cacheKey = JSON.stringify(query)
        if (!choices.has(cacheKey)) {
          choices.set(cacheKey, decideQuestion(key, query).catch(() => {
            choices.delete(cacheKey)
            return query.focus
          }))
        }
        return send(200, { question: await choices.get(cacheKey) })
      } catch {
        return send(400, {})
      }
    })
  }

  return {
    plugins: [
      { name: 'serve-up-question-provider', configureServer: attach, configurePreviewServer: attach },
      {
        name: 'serve-up-offline',
        generateBundle(_options, bundle) {
          const files = ['./', ...Object.keys(bundle).map(file => './' + file)]
          const fingerprint = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 16)
          this.emitFile({
            type: 'asset',
            fileName: 'sw.js',
            source: `
const files = ${JSON.stringify(files)}
const cacheName = 'serve-up-${fingerprint}'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('serve-up-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate' && url.pathname === new URL(self.registration.scope).pathname) {
    event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match('./')))
    return
  }
  if (!files.some(file => new URL(file, self.registration.scope).href === url.href)) return
  if (event.request.headers.has('range')) return
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(event.request)
    return cached || fetch(event.request)
  }))
})
`,
          })
        },
      },
    ],
  }
})
