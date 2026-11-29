import assert from 'node:assert/strict'
import { captureMessage, nextQuestion } from '../../src/conversation.js'
import { buildQuestionRequest, parseQuestion } from '../../src/question-provider.js'

const values = { name: { value: 'किरण' }, need: { value: 'उज्ज्वला' }, connection: { value: 'नहीं' } }
const memory = { serviceId: 'ujjwala', question: 'village', values }
for (const reply of [
  'मांगरोला, देवास', 'मांगरोला देवास', 'माँगरोला, देवास।',
  'मैं मांगरोला, देवास से हूँ', 'मेरा गाँव मांगरोला, देवास', 'Mangrola, Dewas',
]) {
  const output = captureMessage(reply, memory, 1)
  assert.ok(output.values.village?.value, reply)
  assert.ok(output.values.district?.value, reply)
  assert.equal(output.values.state.value, 'मध्य प्रदेश', reply)
  assert.equal(nextQuestion(output.values, output.serviceId), undefined, reply)
}
const first = captureMessage('मांगरोला, देवास', memory, 1)
assert.equal(first.values.village.value, 'मांगरोला')
assert.equal(first.values.district.value, 'देवास')
for (const reply of ['देवास', 'देवास, मध्य प्रदेश']) {
  const output = captureMessage(reply, memory, 1)
  assert.equal(output.values.district.value, 'देवास')
  assert.equal(nextQuestion(output.values, output.serviceId), 'village')
}
const unknown = captureMessage('रामपुर, सीहोर', memory, 1)
assert.equal(unknown.values.village.value, 'रामपुर')
assert.equal(unknown.values.district.value, 'सीहोर')
assert.equal(nextQuestion(unknown.values, unknown.serviceId), 'state')
assert.equal(captureMessage('हाँ, नहीं', memory, 1).values.village, undefined)
const corrected = captureMessage('जिला: इंदौर', { ...memory, question: 'district', values: first.values }, 1)
assert.equal(corrected.values.state, undefined)
const jev = buildQuestionRequest(parseQuestion(JSON.stringify({
  service: 'ujjwala', missing: ['name', 'connection'], focus: 'name', recent: ['village', 'district', 'state'],
  address: { village: first.values.village.value, district: first.values.district.value },
})))
assert.doesNotMatch(JSON.stringify(jev), /मांगरोला|देवास|मध्य प्रदेश/)
console.log('Location replies, missing and corrected fields, and Jev address privacy passed.')

const english = { ...memory, question: 'district', values: { ...values, village: { value: 'Mangrola' } } }
for (const reply of ['Dewas.', 'dewas', 'Dewas district.', 'I live in Dewas.', 'I am from Dewas.', 'Dewas, Madhya Pradesh']) {
  const output = captureMessage(reply, english, 0)
  assert.equal(output.values.district.value.toLowerCase(), 'dewas', reply)
  assert.equal(output.values.state.value, 'Madhya Pradesh', reply)
  assert.equal(nextQuestion(output.values, output.serviceId), undefined, reply)
}
for (const reply of ['Which district do I live in?', 'Which district do you live in?', 'I don’t know.', 'आप किस ज़िले में रहते हैं?']) {
  assert.equal(captureMessage(reply, english, 0).values.district, undefined, reply)
}
const full = captureMessage('I live in Mangrola in Dewas district.', english, 0)
assert.equal(full.values.district.value, 'Dewas')
assert.equal(captureMessage('north goa.', english, 0).values.district.value, 'north goa')
console.log('English district speech, punctuation, multiword replies, and prompt echoes passed.')

const opening = { serviceId: null, question: null, values: {} }
for (const [paragraph, locale, village, district, state] of [
  ['मुझे उज्ज्वला चाहिए। मेरा नाम किरण है। मैं मांगरोला, देवास से हूँ। मेरे घर में एलपीजी कनेक्शन नहीं है।', 1, 'मांगरोला', 'देवास', 'मध्य प्रदेश'],
  ['मेरा नाम किरण है। मैं मांगरोला देवास से हूँ और मुझे उज्ज्वला चाहिए। मेरे घर में एलपीजी कनेक्शन नहीं है।', 1, 'मांगरोला', 'देवास', 'मध्य प्रदेश'],
  ['I need Ujjwala. Name: Kiran. Mangrola, Dewas. My household does not have an LPG connection.', 0, 'Mangrola', 'Dewas', 'Madhya Pradesh'],
  ['I need Ujjwala. My name is Kiran. I’m from Mangrola Dewas. My household does not have an LPG connection.', 0, 'Mangrola', 'Dewas', 'Madhya Pradesh'],
  ['My name is Kiran. I’m from Mangrola, Dewas, and I need Ujjwala. My household does not have an LPG connection.', 0, 'Mangrola', 'Dewas', 'Madhya Pradesh'],
  ['I want Ujjwala. My name is Kiran. My village is Rampur, Sehore. State: Madhya Pradesh. My household does not have an LPG connection.', 0, 'Rampur', 'Sehore', 'Madhya Pradesh'],
]) {
  const result = captureMessage(paragraph, opening, locale)
  assert.equal(result.values.village?.value, village, paragraph)
  assert.equal(result.values.district?.value, district, paragraph)
  assert.equal(result.values.state?.value, state, paragraph)
  assert.equal(nextQuestion(result.values, result.serviceId), undefined, paragraph)
}
const changed = captureMessage('I want eShram. My village is Mangrola, Dewas. Correction: District: Indore.', opening, 0)
assert.equal(changed.values.district.value, 'Indore')
assert.equal(changed.values.state, undefined)
const unrelated = captureMessage('I need eShram. I visited Mangrola, Dewas last year.', opening, 0)
assert.equal(unrelated.values.village, undefined)
console.log('Opening paragraphs fill addresses without prompting, and later corrections win.')
