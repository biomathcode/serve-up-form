import { services } from './services.js'
import { readLocationReply, readShortPlace } from './locations.js'

export const intakeTasks = ['name', 'location', 'form']
const instructions = {
  name: 'Select the applicant’s own explicitly stated name. Ignore relatives, places and schemes. Choose unknown if unclear.',
  location: 'Select the explicitly stated home address of the applicant. Ignore birthplace and third-party locations. Choose unknown if unclear.',
  form: 'Select the single government application requested by the speaker. A reference to a document or another scheme is not a request. Choose unknown if unclear.',
}

export function intakeEvidence(text) {
  // Remove identifier-bearing tokens (including spaced digits) before any model request.
  return text.replace(/\S*@\S+|[^\s,।;]*\p{N}[^\s,।;]*/gu, ' ').slice(0, 1200).trim()
}

export function intakeCandidates(task, text, values) {
  if (task === 'form') return Object.fromEntries(Object.entries(services).map(([id, s]) => [id, s.title[0]]))
  if (task === 'location') {
    const place = Object.fromEntries(['village', 'district', 'state'].filter(k => readShortPlace(values[k]?.value || '')).map(k => [k, values[k].value]))
    const options = Object.keys(place).length ? { stated: place } : {}
    for (const clause of text.split(/[.;!?।\n]/u)) {
      const labeled = clause.match(/(?:home address|residential address|address|पता)\s*[:：]\s*(.+)/iu)
      const address = labeled && readLocationReply(labeled[1], 'village')
      if (address) options.address = address
    }
    return options
  }
  const names = new Set()
  if (values.name?.value) names.add(values.name.value)
  for (const clause of text.split(/[,.!?;।\n]/u)) {
    const candidate = clause.trim().replace(/^(?:this is|myself|i go by)\s+/iu, '')
    if (candidate !== clause.trim() && readShortPlace(candidate)) names.add(candidate)
  }
  return Object.fromEntries([...names].map((name,i) => ['n'+i,name]))
}

export function intakeRequest(task, text, candidates) {
  const criteria = { unknown: 'No clear supported answer' }
  for (const [key, value] of Object.entries(candidates)) criteria[key] = typeof value === 'string' ? value : JSON.stringify(value)
  // Include an explicit empty slot so even an empty shortlist has two outcomes.
  if (Object.keys(criteria).length === 1) criteria.absent = 'No candidate supplied'
  return { state: { utterance: text }, questions: { decision: { type: 'choice', instructions: instructions[task], criteria } } }
}

export async function firstTurnDecisions(model, text, captured, index) {
  const evidence = intakeEvidence(text)
  const decisions = await Promise.all(intakeTasks.map(async task => {
    const candidates = intakeCandidates(task, evidence, captured.values)
    try {
      const response = await fetch('/api/intake', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, task, text: evidence }), signal: AbortSignal.timeout(4500) })
      if (!response.ok) return
      const { choice } = await response.json()
      if (Object.hasOwn(candidates, choice)) return { task, choice, value: candidates[choice] }
    } catch { /* Keep the local result if the provider is unavailable. */ }
  }))
  for (const d of decisions.filter(Boolean)) {
    if (d.task === 'form' && !captured.serviceId) {
      captured.serviceId = d.choice
      captured.values.need = { value: services[d.choice].objective[index], origin: model }
    } else if (d.task === 'location') {
      for (const [key, value] of Object.entries(d.value)) {
        if (!captured.values[key]) captured.values[key] = { value, origin: model }
      }
    } else if (d.task === 'name' && !captured.values.name) {
      captured.values.name = { value: d.value, origin: model }
    }
  }
}
