import { captureMessage } from './conversation.js'
import { extractAadhaarCandidate, normalizeDigits, readOptionalDetails, readPersonalAndIdentityDetails } from './application-details.js'

const addressFields = new Set(['village', 'district', 'state', 'pin', 'localAuthority', 'subdistrict'])
const identityFields = new Set(['aadhaarMasked', 'pan', 'voterId', 'rationCard'])
const financialFields = new Set(['bankAccount', 'ifsc', 'annualIncome'])

export function getPiiLabelTheme(label) {
  if (addressFields.has(label)) return { bg: '#e8f2fa', border: '#5481a7', ink: '#18466b' }
  if (identityFields.has(label)) return { bg: '#faede8', border: '#b96b56', ink: '#75382a' }
  if (financialFields.has(label)) return { bg: '#e8f3ed', border: '#52876a', ink: '#24583b' }
  return { bg: '#f1ebf7', border: '#8c70a8', ink: '#4e3a66' }
}

export function inspectDraft(text, localeIndex) {
  const spans = []
  if (!text.trim()) return { spans, updates: {}, aadhaarCandidate: null }

  const captured = captureMessage(text, { values: {}, serviceId: null, question: null }, localeIndex)
  const updates = {
    ...Object.fromEntries(Object.entries(captured.values)
      .filter(([, entry]) => entry.origin === 'conversation')
      .map(([key, entry]) => [key, entry.value])),
    ...readOptionalDetails(captured.text),
    ...readPersonalAndIdentityDetails(captured.text, localeIndex),
  }
  const aadhaarCandidate = extractAadhaarCandidate(text)
  const values = { ...updates, ...(aadhaarCandidate && { aadhaarMasked: aadhaarCandidate.digits }) }
  const normalized = normalizeDigits(text)
  for (const [label, value] of Object.entries(values)) {
    const escaped = value.trim().replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')
    if (!escaped) continue
    const pattern = /^\d{6,18}$/.test(escaped) ? escaped.split('').join('[\\s./·-]*') : escaped
    const matches = normalized.matchAll(new RegExp(`(?<![\\p{L}\\p{M}\\p{Nd}])${pattern}(?![\\p{L}\\p{M}\\p{Nd}])`, 'giu'))
    for (const match of matches) {
      spans.push({ label, start: match.index, end: match.index + match[0].length })
    }
  }

  // Prioritize an Aadhaar span when a shorter field value overlaps it.
  spans.sort((a, b) => Number(b.label === 'aadhaarMasked') - Number(a.label === 'aadhaarMasked')
    || (b.end - b.start) - (a.end - a.start) || a.start - b.start)
  const disjoint = []
  for (const span of spans) {
    if (!disjoint.some(other => span.start < other.end && other.start < span.end)) disjoint.push(span)
  }
  return { spans: disjoint.sort((a, b) => a.start - b.start), updates, aadhaarCandidate }
}

export function redactWithSpans(text, spans, template = '[•••]') {
  if (!spans?.length) return text
  const parts = []
  let last = 0
  for (const span of spans) {
    if (span.start < last) continue
    parts.push(text.slice(last, span.start))
    parts.push(template.replaceAll('{label}', span.label))
    last = span.end
  }
  parts.push(text.slice(last))
  return parts.join('')
}

export function segmentTextWithSpans(text, spans) {
  if (!text) return []
  if (!spans?.length) return [{ type: 'text', text, start: 0, end: text.length }]

  const segments = []
  let cursor = 0
  for (const span of spans) {
    if (span.start < cursor || span.end <= span.start) continue
    if (span.start > cursor) {
      segments.push({ type: 'text', text: text.slice(cursor, span.start), start: cursor, end: span.start })
    }
    segments.push({
      type: 'entity',
      text: text.slice(span.start, span.end),
      start: span.start,
      end: span.end,
      label: span.label,
    })
    cursor = span.end
  }
  if (cursor < text.length) {
    segments.push({ type: 'text', text: text.slice(cursor), start: cursor, end: text.length })
  }
  return segments
}
