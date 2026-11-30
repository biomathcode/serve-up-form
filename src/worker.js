import { intakeTasks, intakeCandidates, intakeEvidence, intakeRequest } from './intake.js'
import { captureMessage } from './conversation.js'
import { decideQuestion, parseQuestion } from './question-provider.js'

async function readBody(request, limit) {
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let body = ''
  while (reader) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      throw new Error('Request too large')
    }
    body += decoder.decode(value, { stream: true })
  }
  return body + decoder.decode()
}

const productionOrigin = 'https://serve-up.sharma-pratik2016.workers.dev'

async function resolveWithLaya(request, env, url) {
  const { origin } = url
  if (origin !== productionOrigin || request.headers.get('Origin') !== productionOrigin ||
      request.headers.get('Sec-Fetch-Site') !== 'same-origin') {
    return new Response(null, { status: 403 })
  }
  if (!env.LAYA_UPSTREAM_TOKEN || !env.LAYA_ENDPOINT) {
    return new Response(null, { status: 503 })
  }

  const { success } = await env.QUESTION_LIMIT.limit({ key: 'laya:' + (request.headers.get('CF-Connecting-IP') || 'local') })
  if (!success) return new Response(null, { status: 429 })

  let address
  try {
    const body = await readBody(request, 2048)
    const { language, village, district = '', state = '' } = JSON.parse(body)
    const place = /^[\p{L}\p{M} .'’\u002d]{0,100}$/u
    if (!['en', 'hi', 'ta', 'te'].includes(language) || !village?.trim() ||
        ![village, district, state].every(value => typeof value === 'string' && place.test(value))) {
      return new Response(null, { status: 400 })
    }
    address = { language, village, district, state }
  } catch {
    return new Response(null, { status: 400 })
  }

  try {
    const response = await fetch(env.LAYA_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.LAYA_UPSTREAM_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(address),
      signal: AbortSignal.timeout(75000),
    })
    if (!response.ok) return new Response(null, { status: 502 })
    return Response.json(await response.json(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return new Response(null, { status: 502 })
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname === '/api/intake') {
      if (request.method !== 'POST') return new Response(null, { status: 405 })
      if (request.headers.get('Origin') !== url.origin) return new Response(null, { status: 403 })
      let query
      try { query = JSON.parse(await readBody(request, 6000)) } catch { return new Response(null, { status: 400 }) }
      if (!query || !intakeTasks.includes(query.task) || !['jev','laya'].includes(query.model) ||
          typeof query.text !== 'string' || query.text.length > 1200) return new Response(null, { status: 400 })
      const { success } = await env.QUESTION_LIMIT.limit({key: 'intake:' + (request.headers.get('CF-Connecting-IP') || 'local')})
      if (!success) return new Response(null, { status: 429 })
      const text = intakeEvidence(query.text)
      const candidates = intakeCandidates(query.task, text, captureMessage(text, {values:{}}).values)
      const payload = intakeRequest(query.task, text, candidates)
      try {
        const isJev = query.model === 'jev'
        const upstream = await fetch(isJev ? 'https://api.typesafe.ai/v1/systemone' : new URL('intake', env.LAYA_ENDPOINT), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (isJev ? env.JEV_API_KEY : env.LAYA_UPSTREAM_TOKEN) },
          body: JSON.stringify(isJev ? { model: 'jev-latest', ...payload } : payload),
          signal: AbortSignal.timeout(isJev ? 5000 : 75000),
        })
        if (!upstream.ok) return new Response(null, { status: 502 })
        const d = (await upstream.json()).answers?.decision
        return Response.json({choice: Object.hasOwn(candidates, d?.choice) && d.probabilities?.[d.choice] >= 0.75 ? d.choice : 'unknown'}, {headers:{'Cache-Control':'no-store'}})
      } catch { return new Response(null, { status: 502 }) }
    }
    if (url.pathname === '/api/laya') {
      if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
      return resolveWithLaya(request, env, url)
    }
    if (url.pathname !== '/api/question') return new Response(null, { status: 404 })
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
    if (!env.JEV_API_KEY) return new Response(null, { status: 503 })

    let query
    try {
      query = parseQuestion(await readBody(request, 512))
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
