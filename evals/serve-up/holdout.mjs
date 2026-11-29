import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { captureMessage, nextQuestion, redact } from '../../src/conversation.js'

const number = JSON.parse((await readFile(new URL('./data/samples.jsonl', import.meta.url), 'utf8')).split('\n')[0]).aadhaar.testValue
const unicode = number.replace(/\d/g, digit => String.fromCharCode(0x966 + Number(digit)))
const cases = [
  ['address clauses', 'en', 'I need Ujjwala. I live in Gopalpur in Unnao district. That’s in Uttar Pradesh. My name is Kajal Verma. My household does not have an LPG connection.', 'ujjwala', { name: 'Kajal Verma', village: 'Gopalpur', district: 'Unnao', state: 'Uttar Pradesh' }, null],
  ['missing state', 'en', 'Please help with PM-KISAN. My name is Asif Ali. Village: Chandpur. District: Bijnor. My family owns cultivable land.', 'kisan', { name: 'Asif Ali', district: 'Bijnor', state: undefined }, 'state'],
  ['Hindi address', 'hi', 'मुझे ई-श्रम चाहिए। मैं राधिका पाल हूँ। मेरा शहर हरदोई है। ज़िला: हरदोई। राज्य: उत्तर प्रदेश। काम: घरेलू कामगार।', 'eshram', { name: 'राधिका पाल', occupation: 'घरेलू कामगार', state: 'उत्तर प्रदेश' }, null],
  ['unknown district', 'hi', 'मुझे ग्रामीण रोज़गार के लिए पंजीकरण कराना है। मेरा नाम मोहन दास है। मेरा गाँव सोनपुर है। राज्य: बिहार। काम चाहने वाले वयस्क: मोहन दास, उम्र 31।', 'rural', { name: 'मोहन दास', district: undefined, state: 'बिहार' }, 'district'],
  ['correction', 'en', 'I want PM Vishwakarma. Name: Nisha Das. Town: Dhar. District: Indore. State: Madhya Pradesh. My trade is pottery. Correction, district: Dhar.', 'vishwakarma', { district: 'Dhar', occupation: 'pottery' }, null],
  ['surname distinct from intent', 'en', 'My name is Sona Vishwakarma. I need a library card.', null, { name: 'Sona Vishwakarma' }, 'village'],
  ['label in punctuation-free reply', 'en', 'I need an Ujjwala connection my name is Kavita Roy district Bhagalpur state Bihar', 'ujjwala', { name: 'Kavita Roy', district: 'Bhagalpur', state: 'Bihar', connection: undefined }, 'village'],
  ['masked irregular grouping', 'en', 'I want eShram. My name is Mala Roy. My Aadhaar number is ' + number.slice(0, 2) + ' ' + number.slice(2, 7) + '-' + number.slice(7) + '.', 'eshram', { name: 'Mala Roy' }, 'village'],
  ['masked individually spaced digits', 'hi', 'मुझे उज्ज्वला चाहिए। मेरा नाम सीमा राव है। आधार कार्ड नंबर ' + [...unicode].join(' ') + '।', 'ujjwala', { name: 'सीमा राव' }, 'village'],
  ['address heading is not a name', 'hi', 'मुझे पीएम-किसान सहायता चाहिए। मैं सीहोर ज़िले से हूँ। मेरा गाँव रामपुर है।', 'kisan', { name: undefined, district: 'सीहोर', village: 'रामपुर' }, 'name'],
]
const results = cases.map(([name, language, text, service, expected, question]) => {
  const output = captureMessage(text, { values: {}, question: null, serviceId: null }, Number(language === 'hi'))
  const view = Object.fromEntries(Object.keys(expected).map(key => [key, output.values[key]?.value]))
  let passed = true
  try {
    assert.deepEqual(view, expected)
    assert.equal(output.serviceId, service)
    assert.equal(nextQuestion(output.values, output.serviceId) ?? null, question)
    assert.ok(!output.text.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966)).replace(/\D/g, '').includes(number))
    assert.ok(!Object.values(output.values).some(value => /\p{Nd}{12}/u.test(value.value)))
  } catch {
    passed = false
  }
  return { name, language, passed, expected, actual: view, expectedQuestion: question, actualQuestion: nextQuestion(output.values, output.serviceId) ?? null }
})
assert.equal(redact('counter: 1234567890123'), 'counter: 1234567890123')
assert.ok(!redact('number ' + number).includes(number))
console.log(JSON.stringify(results.filter(row => !row.passed), null, 2))
console.log(results.filter(row => row.passed).length + '/' + results.length + ' additional cases passed.')
await writeFile(new URL('./data/holdout-results.json', import.meta.url), JSON.stringify(results, null, 2) + '\n')
