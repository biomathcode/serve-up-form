import assert from 'node:assert/strict'
import { writeFile, mkdir } from 'node:fs/promises'
import { applicationFields, captureMessage, nextQuestion } from '../../src/conversation.js'
import { services } from '../../src/services.js'
import { createApplicationPdf, readApplication } from '../../src/documents.js'

const given = [
  ['Meera','मीरा'], ['Kiran','किरण'], ['Saira','सायरा'], ['Rekha','रेखा'], ['Mohan','मोहन'],
  ['Asha','आशा'], ['Neelam','नीलम'], ['Farida','फ़रीदा'], ['Anita','अनीता'], ['Deepak','दीपक'],
  ['Geeta','गीता'], ['Ramesh','रमेश'], ['Poonam','पूनम'], ['Radha','राधा'], ['Kabir','कबीर'],
  ['Uma','उमा'], ['Suman','सुमन'], ['Zoya','ज़ोया'], ['Isha','ईशा'], ['Vikas','विकास'],
]
const surnames = [['Sharma','शर्मा'],['Yadav','यादव'],['Khan','खान'],['Kumari','कुमारी'],['Sahu','साहू']]
const places = [
  [['Rampur','रामपुर'],['Sehore','सीहोर'],['Madhya Pradesh','मध्य प्रदेश']],
  [['Devpur','देवपुर'],['Gaya','गया'],['Bihar','बिहार']],
  [['Sitapur','सीतापुर'],['Sitapur','सीतापुर'],['Uttar Pradesh','उत्तर प्रदेश']],
  [['Kekri','केकड़ी'],['Ajmer','अजमेर'],['Rajasthan','राजस्थान']],
  [['Baragaon','बड़ागाँव'],['Barabanki','बाराबंकी'],['Uttar Pradesh','उत्तर प्रदेश']],
  [['Dharampur','धरमपुर'],['Valsad','वलसाड'],['Gujarat','गुजरात']],
  [['Sonpur','सोनपुर'],['Saran','सारण'],['Bihar','बिहार']],
  [['Sangamner','संगमनेर'],['Ahilyanagar','अहिल्यानगर'],['Maharashtra','महाराष्ट्र']],
  [['Bhanpur','भानपुर'],['Basti','बस्ती'],['Uttar Pradesh','उत्तर प्रदेश']],
  [['Nandgaon','नांदगाँव'],['Nashik','नाशिक'],['Maharashtra','महाराष्ट्र']],
]
const goals = {
  kisan: [['I want to register for PM-KISAN.','मुझे पीएम-किसान सहायता चाहिए।'], ['I need farm income support.','मुझे किसान सम्मान निधि के लिए मदद चाहिए।']],
  ujjwala: [['I need an Ujjwala LPG connection.','मुझे उज्ज्वला रसोई गैस कनेक्शन चाहिए।'], ['I want cooking gas for my household.','मुझे घर के लिए रसोई गैस चाहिए।']],
  rural: [['I want to register for rural work.','मुझे ग्रामीण रोज़गार के लिए पंजीकरण कराना है।'], ['I need an employment registration for my household.','मुझे अपने परिवार के लिए काम का पंजीकरण चाहिए।']],
  eshram: [['I want to register on eShram.','मुझे ई-श्रम पर पंजीकरण कराना है।'], ['I need unorganised worker registration.','मुझे असंगठित कामगार के तौर पर पंजीकरण कराना है।']],
  vishwakarma: [['I want to apply for PM Vishwakarma.','मैं पीएम विश्वकर्मा के लिए आवेदन करना चाहती हूँ।'], ['I need artisan registration.','मुझे कारीगर योजना में पंजीकरण कराना है।']],
}
const styles = ['Labeled sentences','Goal last','Reordered details','Speech without punctuation','Informal phrasing','Code-switching','Explicit correction','Multiline narration','One detail omitted','Unstated location']
const mult = [
 [0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],
 [3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],
 [6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],
 [9,8,7,6,5,4,3,2,1,0],
]
const perm = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]]
const ascii = text => text.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966))
const devanagari = text => text.replace(/\d/g, d => String.fromCharCode(0x966 + Number(d)))
function checksum(text) {
  return [...text].reverse().reduce((carry, digit, i) => mult[carry][perm[i % 8][Number(digit)]], 0)
}
function invalidAadhaar(i) {
  const stem = String(98700000000 + i * 871)
  const validDigit = Array.from({length:10}, (_, n) => n).find(digit => checksum(stem + digit) === 0)
  return stem + ((validDigit + 1) % 10)
}

function createSample(serviceId, lang, style, serial, serviceIndex) {
  const hi = lang === 'hi'
  const col = hi ? 1 : 0
  const loc = places[(style + 2 * serviceIndex + col) % places.length]
  const name = given[(style + 10 * col) % given.length][col] + ' ' + surnames[serviceIndex][col]
  const [village, district, state] = loc.map(pair => pair[col])
  const otherName = hi ? 'रवि कुमार' : 'Ravi Kumar'
  const age = 26 + serial % 32
  const applicant = { name, village, district, state }
  const goal = goals[serviceId][style === 4 || style === 5 ? 1 : 0][col]
  const field = services[serviceId].field
  const land = style % 3 !== 1
  const connection = style % 4 === 0
  const occupations = serviceId === 'eshram' ? [
    ['domestic worker','घरेलू कामगार'],['construction helper','निर्माण सहायक'],['tailor','दर्जी'],['street vendor','रेहड़ी विक्रेता'],
  ] : [
    ['carpentry','बढ़ईगीरी'],['pottery','कुम्हारी'],['tailoring','सिलाई'],['basket weaving','टोकरी बुनाई'],
  ]
  const occupation = occupations[style % occupations.length][col]
  const household = hi ? `${name}, उम्र ${age}, और ${otherName}, उम्र ${age + 2}` :
    `${name}, age ${age}, and ${otherName}, age ${age + 2}`
  const extra = {
    land: hi ? `मेरे परिवार के नाम खेती की ज़मीन ${land ? '' : 'नहीं '}है` : `My family ${land ? 'owns' : 'does not own'} cultivable land`,
    connection: hi ? `मेरे घर में एलपीजी कनेक्शन ${connection ? '' : 'नहीं '}है` : `My household ${connection ? 'has an' : 'does not have an'} LPG connection`,
    household,
    occupation,
  }[field]
  const detail = field === 'household' ? (hi ? 'काम चाहने वाले वयस्क: ' : 'Household adults seeking work: ') + extra :
    field === 'occupation' ? (hi ? 'काम: ' : 'Occupation: ') + extra : extra
  const values = { need: services[serviceId].objective[col], ...applicant, [field]: extra }
  const standard = hi ? [`मेरा नाम ${name} है`, `मेरा गाँव ${village} है`, `ज़िला: ${district}`, `राज्य: ${state}`] :
    [`My name is ${name}`, `My village is ${village}`, `District: ${district}`, `State: ${state}`]
  let parts = [goal, ...standard, detail]
  let delimiter = hi ? '। ' : '. '
  if (style === 1) parts = [...standard, detail, goal]
  if (style === 2) parts = [goal, standard[3], detail, standard[0], standard[2], standard[1]]
  if (style === 3) delimiter = ' '
  if (style === 4) {
    parts = hi ? [goal, `मैं ${name} हूँ`, `मैं ${village} में रहती हूँ`, `मैं ${district} ज़िले से हूँ`, `हम ${state} में रहते हैं`, detail] :
      [goal, `I'm ${name}`, `I live in ${village} in ${district} district`, `That's in ${state}`, detail]
  }
  if (style === 5) parts = hi ?
    [goal, standard[0], `Village: ${village}`, standard[2], `State: ${state}`, detail] :
    [goal, standard[0], `मेरा गाँव ${village} है`, `ज़िला: ${district}`, standard[3], detail]
  if (style === 6) parts = [goal, hi ? 'ज़िला: भोपाल' : 'District: Bhopal', ...standard, detail]
  if (style === 7) delimiter = '\n'
  if (style === 8) {
    parts = [goal, ...standard]
    delete values[field]
  }
  if (style === 9) {
    parts = [goal, standard[0], standard[1], detail]
    delete values.district
    delete values.state
  }
  const digits = invalidAadhaar(serial)
  assert.notEqual(checksum(digits), 0)
  const format = ['plain','spaces','hyphens','Devanagari','mixed separators'][style % 5]
  const groups = digits.match(/.{4}/g)
  const id = format === 'spaces' ? groups.join(' ') : format === 'hyphens' ? groups.join('-') :
    format === 'Devanagari' ? devanagari(groups.join(' ')) : format === 'mixed separators' ? groups[0] + ' – ' + groups[1] + '/' + groups[2] : digits
  parts.push((hi ? 'परीक्षण आधार नंबर ' : 'Test Aadhaar number ') + id)
  return {
    id: 'SU-' + String(serial).padStart(3, '0'), language: lang, service: serviceId, style: styles[style],
    profile: { ...applicant, requestedService: goals[serviceId][0][col], extraField: field, extraDetail: extra },
    aadhaar: { testValue: id, format, intentionallyInvalid: true },
    paragraph: parts.map(part => part.replace(/[.।]$/u, '')).join(delimiter) + (hi ? '।' : '.'),
    expected: values,
  }
}

const normalize = text => text?.normalize('NFC').toLocaleLowerCase().trim().replace(/\s+/gu, ' ').replace(/[.!?।]+$/u, '')
const hasId = (text, id) => ascii(text).replace(/[\D]/g, '').includes(ascii(id).replace(/[\D]/g, ''))
const escapeCsv = value => '"' + String(value).replace(/"/g, '""') + '"'
const corpus = []
for (const [serviceIndex, key] of Object.keys(services).entries()) {
  for (const lang of ['en', 'hi']) {
    for (let style = 0; style < 10; style++) corpus.push(createSample(key, lang, style, corpus.length + 1, serviceIndex))
  }
}
assert.equal(corpus.length, 100)
assert.equal(new Set(corpus.map(sample => ascii(sample.aadhaar.testValue).replace(/\D/g, ''))).size, 100)
const results = []
for (const sample of corpus) {
  const expectedKeys = applicationFields(sample.service)
  const col = sample.language === 'hi' ? 1 : 0
  const captured = captureMessage(sample.paragraph, { values: {}, question: null, serviceId: null }, col)
  const actual = Object.fromEntries(Object.entries(captured.values).map(([k, v]) => [k, v.value]))
  const fields = {}
  for (const key of expectedKeys) {
    const want = sample.expected[key]
    const got = actual[key]
    fields[key] = want === undefined ? (got === undefined ? 'correct blank' : 'false fill') :
      got === undefined ? 'missing' : normalize(want) === normalize(got) ? 'correct' : 'incorrect'
  }
  const allPresent = expectedKeys.every(key => sample.expected[key] !== undefined)
  const allCorrect = Object.values(fields).every(value => ['correct', 'correct blank'].includes(value))
  const next = nextQuestion(captured.values, captured.serviceId)
  const ready = !next
  const serviceMatch = captured.serviceId === sample.service
  const idRedacted = !hasId(captured.text, sample.aadhaar.testValue)
  const idInFields = Object.values(actual).some(value => hasId(value, sample.aadhaar.testValue))
  let pdf = 'not attempted'
  if (sample.language === 'en' && ready && Object.values(actual).every(value => /^[\x00-\x7f]*$/.test(value))) {
    const output = await readApplication(await createApplicationPdf(captured.values, captured.serviceId ?? null, 0))
    pdf = applicationFields(captured.serviceId).every(key => output[key]?.value === actual[key]) ? 'round-trip passed' : 'round-trip failed'
  }
  results.push({
    id: sample.id, language: sample.language, service: sample.service, style: sample.style, aadhaarFormat: sample.aadhaar.format,
    fields, actual, next: next ?? null, ready, allPresent, allCorrect, serviceMatch, idRedacted, idInFields, pdf,
    falseReady: ready && (!allPresent || !allCorrect || !serviceMatch),
  })
}
await mkdir(new URL('./data/', import.meta.url), { recursive: true })
await writeFile(new URL('./data/samples.jsonl', import.meta.url), corpus.map(row => JSON.stringify(row)).join('\n') + '\n')
await writeFile(new URL('./data/results.json', import.meta.url), JSON.stringify(results, null, 2) + '\n')
const headers = ['id','language','service','style','serviceMatch','allCorrect','ready','falseReady','next','idRedacted','idInFields','pdf','fields']
const csv = results.map(row => headers.map(key => escapeCsv(key === 'fields' ? JSON.stringify(row.fields) : row[key] ?? '')).join(','))
await writeFile(new URL('./data/results.csv', import.meta.url), headers.join(',') + '\n' + csv.join('\n') + '\n')
console.log(JSON.stringify({
  samples: corpus.length, serviceMatches: results.filter(r => r.serviceMatch).length,
  fullyCorrect: results.filter(r => r.allCorrect && r.serviceMatch).length,
  falseReady: results.filter(r => r.falseReady).length,
  idRedacted: results.filter(r => r.idRedacted).length,
  idInFields: results.filter(r => r.idInFields).length,
  pdfChecks: results.filter(r => r.pdf === 'round-trip passed').length,
}, null, 2))
