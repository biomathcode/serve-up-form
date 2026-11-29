import { decideQuestion, parseQuestion } from './question-provider.js'

async function readQuestion(request) {
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let body = ''
  while (reader) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 512) {
      await reader.cancel()
      throw new Error('Request too large')
    }
    body += decoder.decode(value, { stream: true })
  }
  return parseQuestion(body + decoder.decode())
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/question') return new Response(null, { status: 404 })
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
    if (!env.JEV_API_KEY) return new Response(null, { status: 503 })

    let query
    try {
      query = await readQuestion(request)
    } catch {
      return new Response(null, { status: 400 })
    }

    const cacheUrl = new URL('/api/question', url)
    cacheUrl.searchParams.set('question-v2', JSON.stringify(query))
    const cacheKey = new Request(cacheUrl)
    const cached = await caches.default.match(cacheKey)
    if (cached) return cached

    const { success } = await env.QUESTION_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' })
    if (!success) return new Response(null, { status: 429 })

    try {
      const question = await decideQuestion(env.JEV_API_KEY, query)
      const result = Response.json({ question }, { headers: { 'Cache-Control': 'public, max-age=3600' } })
      ctx.waitUntil(caches.default.put(cacheKey, result.clone()).catch(() => {}))
      return result
    } catch (error) {
      console.warn('Jev decision unavailable', error.message)
      return new Response(null, { status: 502 })
    }
  },
}
