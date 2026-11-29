import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { checkAadhaar } from '../../src/aadhaar.js'
import { readOptionalDetails } from '../../src/application-details.js'
import { captureMessage, nextQuestion } from '../../src/conversation.js'
import { createApplicationPdf, readApplication } from '../../src/documents.js'

const sample = JSON.parse((await readFile(new URL('./data/samples.jsonl', import.meta.url), 'utf8')).split('\n')[0])
const invalid = sample.aadhaar.testValue
assert.deepEqual(checkAadhaar(invalid), { status: 'checksum' })
assert.deepEqual(checkAadhaar(invalid.slice(0, 11)), { status: 'format' })
assert.deepEqual(checkAadhaar(''), { status: 'format' })
const stem = invalid.slice(0, 11)
const matchingEndings = Array.from({ length: 10 }, (_, i) => checkAadhaar(stem + i)).filter(result => result.status === 'passed')
assert.equal(matchingEndings.length, 1)
assert.deepEqual(Object.keys(matchingEndings[0]).sort(), ['lastFour', 'status'])
assert.deepEqual(readOptionalDetails('पिन: ४५५००१। ग्राम पंचायत: नमूना पंचायत।'), { pin: '455001', localAuthority: 'नमूना पंचायत' })
assert.deepEqual(readOptionalDetails('PIN: ' + invalid), {})

const turn = captureMessage(
  'I need Ujjwala. My name is Sample Applicant. My village is Rampur, Sehore. State: Madhya Pradesh. My household does not have an LPG connection. PIN: 455001. Gram Panchayat: Sample Panchayat.',
  { serviceId: null, question: null, values: {} },
  0,
)
assert.equal(nextQuestion(turn.values, turn.serviceId), undefined)
const input = { ...turn.values, familyProof: { value: 'Available' }, addressProof: { value: 'Need to arrange' }, aadhaar: { value: invalid } }
const pdf = await createApplicationPdf(input, turn.serviceId, 0)
const decoded = await readApplication(pdf)
assert.equal(decoded.pin.value, '455001')
assert.equal(decoded.localAuthority.value, 'Sample Panchayat')
assert.equal(decoded.familyProof.value, 'Available')
assert.equal(decoded.addressProof.value, 'Need to arrange')
assert.ok(!('aadhaar' in decoded))
const raw = await PDFDocument.load(await pdf.arrayBuffer())
assert.equal(raw.getPageCount(), 2)
assert.ok(!raw.getForm().getFields().some(field => /aadhaar/i.test(field.getName())))
console.log('Aadhaar format checks, optional details, PDF paging, and export privacy passed.')
