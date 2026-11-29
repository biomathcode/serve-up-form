import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { buildQuestionRequest, parseQuestion, requestQuestionDecision, selectQuestion } from '../../src/question-provider.js'

const fixtures = [
  { id: 'unknown-objective', missing: ['need','name','district'], focus: 'need', expected: 'need' },
  { id: 'generic-address', missing: ['name','district'], focus: 'district', recent: ['village'], expected: 'district' },
  { id: 'generic-name', missing: ['name','village'], focus: 'name', recent: ['need'], expected: 'name' },
  { id: 'kisan-location', service: 'kisan', missing: ['name','district','state','land'], focus: 'name', recent: ['village'], expected: 'district' },
  { id: 'kisan-no-new-context', service: 'kisan', missing: ['land','district'], focus: 'land', expected: 'land' },
  { id: 'ujjwala-location', service: 'ujjwala', missing: ['name','village','connection'], focus: 'name', recent: ['district'], expected: 'village' },
  { id: 'ujjwala-no-new-context', service: 'ujjwala', missing: ['connection','state'], focus: 'connection', expected: 'connection' },
  { id: 'rural-location', service: 'rural', missing: ['name','district','household'], focus: 'household', recent: ['village'], expected: 'district' },
  { id: 'rural-household', service: 'rural', missing: ['state','household'], focus: 'household', recent: ['district'], expected: 'state' },
  { id: 'eshram-location', service: 'eshram', missing: ['name','state','occupation'], focus: 'occupation', recent: ['village','district'], expected: 'state' },
  { id: 'vishwakarma-address', service: 'vishwakarma', missing: ['district','occupation'], focus: 'occupation', recent: ['village'], expected: 'district' },
  { id: 'vishwakarma-no-new-context', service: 'vishwakarma', missing: ['state','occupation'], focus: 'occupation', expected: 'occupation' },
]

const sample = parseQuestion(JSON.stringify(fixtures[3]))
const confident = { next_field: { choice: 'district', confidence: .9, probabilities: { district: .9 } }, override_default: { noul: .9 } }
assert.equal(selectQuestion(sample, confident), 'district')
assert.equal(selectQuestion(sample, { ...confident, override_default: { noul: .5 } }), 'name')
assert.equal(selectQuestion(sample, { ...confident, next_field: { ...confident.next_field, confidence: .5 } }), 'name')
assert.equal(selectQuestion(sample, { ...confident, next_field: { ...confident.next_field, probabilities: { district: .6 } } }), 'name')
assert.equal(selectQuestion(sample, { ...confident, next_field: { ...confident.next_field, choice: 'aadhaar' } }), 'name')
assert.equal(selectQuestion(sample, undefined), 'name')
assert.throws(() => parseQuestion(JSON.stringify({ ...sample, missing: ['name','aadhaar'] })))
assert.throws(() => parseQuestion(JSON.stringify({ ...sample, recent: ['village','name'] })))
assert.throws(() => parseQuestion(JSON.stringify({ ...sample, service: 'invented' })))
assert.equal(selectQuestion(parseQuestion(JSON.stringify(fixtures[0])), { next_field: { choice: 'district', confidence: .99, probabilities: { district: .99 } }, override_default: { noul: .99 } }), 'need')
const approved = buildQuestionRequest(parseQuestion(JSON.stringify({ ...fixtures[3], name: 'should never be forwarded', aadhaar: 'not forwarded' })))
assert.doesNotMatch(JSON.stringify(approved), /should never be forwarded|not forwarded/i)
console.log('Jev request and threshold checks passed.')
if (!process.argv.includes('--live')) process.exit(0)
if (!process.env.JEV_API_KEY) throw new Error('JEV_API_KEY is required for --live')

const results = []
for (let start = 0; start < fixtures.length; start += 3) {
  const batch = await Promise.all(fixtures.slice(start, start + 3).map(async ({ id, expected, ...input }) => {
    const query = parseQuestion(JSON.stringify(input))
    try {
      const result = await requestQuestionDecision(process.env.JEV_API_KEY, query)
      return { id, expected, query, ...result }
    } catch (error) {
      return { id, expected, query, question: query.focus, error: error.message }
    }
  }))
  results.push(...batch)
}
await writeFile(new URL('./data/jev-results.json', import.meta.url), JSON.stringify(results, null, 2) + '\n')
console.table(results.map(r => ({
  id: r.id, expected: r.expected, default: r.query.focus, choice: r.answers?.next_field?.choice,
  noul: r.answers?.override_default?.noul, selected: r.question, error: r.error,
})))
console.log({
  localExpected: results.filter(r => r.query.focus === r.expected).length,
  rawChoiceExpected: results.filter(r => r.answers?.next_field?.choice === r.expected).length,
  gatedExpected: results.filter(r => r.question === r.expected).length,
  validResponse: results.filter(r => Number.isFinite(r.answers?.override_default?.noul) && r.query.missing.includes(r.answers?.next_field?.choice)).length,
  total: results.length,
})
