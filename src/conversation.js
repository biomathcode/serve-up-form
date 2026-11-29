import { readOptionalDetails } from './application-details.js'
import { findService, services } from './services.js'
import { findAddressInNarrative, findLocationPair, isLocationQuestion, readLocationReply, readShortPlace } from './locations.js'

export const fields = {
  name: ['Name', 'नाम', 'Could you tell me your name?', 'क्या आप अपना नाम बता सकते हैं?'],
  district: ['District', 'ज़िला', 'Which district do you live in?', 'आप किस ज़िले में रहते हैं?'],
  village: ['Village', 'गाँव', 'Which village do you live in?', 'आप किस गाँव में रहते हैं?'],
  state: ['State or UT', 'राज्य या केंद्र शासित प्रदेश', 'Which state or union territory do you live in?', 'आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं?'],
  land: ['Cultivable land ownership', 'खेती की ज़मीन का स्वामित्व', 'Does your family own cultivable land?', 'क्या आपके परिवार के नाम खेती की ज़मीन है?'],
  connection: ['Existing household LPG connection', 'घर का मौजूदा एलपीजी कनेक्शन', 'Does your household already have an LPG connection?', 'क्या आपके घर में पहले से एलपीजी कनेक्शन है?'],
  household: ['Adults seeking work and their ages', 'काम चाहने वाले वयस्क और उनकी उम्र', 'Which adults in your household want work, and how old are they?', 'आपके परिवार में किन वयस्कों को काम चाहिए और उनकी उम्र क्या है?'],
  occupation: ['Work or trade', 'काम या व्यवसाय', 'What kind of work do you do?', 'आप किस तरह का काम करते हैं?'],
  need: ['Assistance requested', 'आवश्यक सहायता', 'What kind of assistance do you need?', 'आपको किस तरह की सहायता चाहिए?'],
}

const aadhaarShape = /(?<!\p{Nd})(?:\p{Nd}{12}|\p{Nd}{4}[\p{Zs}\t\p{Pd}/.·]{1,6}\p{Nd}{4}[\p{Zs}\t\p{Pd}/.·]{1,6}\p{Nd}{4})(?!\p{Nd})/gu
const labeledAadhaar = /((?:\baadhaa?r\b|आधार)(?:\s+(?:card|कार्ड))?(?:\s+(?:number|no\.?|नंबर|संख्या))?(?:\s+(?:is|है))?\s*[:=]?\s*)(\p{Nd}(?:[\p{Nd}\p{Zs}\t\p{Pd}/,·]*\p{Nd})?)/giu
const aadhaarMask = '•••• •••• ••••'

export function redact(text) {
  return text.replace(labeledAadhaar, (match, label, digits) =>
    (digits.match(/\p{Nd}/gu)?.length ?? 0) >= 12 ? label + aadhaarMask : match)
    .replace(aadhaarShape, aadhaarMask)
}

// Speech transcripts often have labels and clauses with no punctuation between them.
const fieldBoundary = /\s+(?=(?:my name is|name\s*:|my (?:village|town) is|(?:village|town|district|state)\s*(?:is\b|:)|(?:district|state)\s+\p{Lu}|i\s+(?:live in|am from|work as|need|want|would like)|i['’](?:m from|d like)|my trade is|that['’]s in|(?:occupation|trade|assistance)\s*:|household adults seeking work\s*:|(?:my|our) (?:family|household)\s+(?:owns|has|does not)|(?:और\s+)?मुझे\s|मेरा नाम|मेरा (?:गाँव|गांव|शहर)|(?:ज़िला|जिला|राज्य)\s*:|(?:काम चाहने वाले वयस्क|काम|व्यवसाय)\s*:|मेरे (?:परिवार के नाम|घर में)|(?:test )?aadhaar(?: number)?\s|(?:परीक्षण )?आधार(?: नंबर)?\s))/giu
const labelInValue = /\b(?:district|state|village|town|name|occupation|trade)\s*:|(?:ज़िला|जिला|राज्य|गाँव|गांव|शहर|काम|व्यवसाय)\s*:/iu
const patterns = {
  name: /(?:my name is|name\s*:|मेरा नाम)\s+([^,.!?।;\n]+?)(?=\s+(?:है|हूँ|हूं)|\s+(?:and\s+)?i(?:\s+(?:am from|need|want)|['’]m from)\b|[,.!?।;\n]|$)/iu,
  district: /(?:district\s*(?:is\b|:)|(?:ज़िला|जिला)\s*(?::|है)?|district(?=\s+\p{L}))\s*([^,.!?।;\n]+)|(?:i live in [^,.!?।;\n]+? in |\bfrom )([^,.!?।;\n]+?)\s+district\b|([^,.!?।;\n]+?)\s+(?:ज़िले|जिले)\s+से/iu,
  village: /(?:my (?:village|town) is|i(?: am|['’]m) from|(?:village|town)\s*(?:is|:)|(?:मेरा\s+)?(?:गाँव|गांव|शहर)(?:\s+का\s+नाम)?)\s*:?\s+([^,.!?।;\n]+?)(?=\s+है|\s+(?:and\s+)?i(?:\s+(?:am from|need|want)|['’]m from)\b|[,.!?।;\n]|$)|i live in\s+([^,.!?।;\n]+?)(?=\s+in\s+[^,.!?।;\n]+\s+district\b|[,.!?।;\n]|$)|मैं\s+([^,.!?।;\n]+?)\s+में\s+(?:रहती|रहता|रहते)\s+(?:हूँ|हूं|हैं)/iu,
  state: /(?:state\s*(?:is\b|:)|state(?=\s+\p{L})|राज्य\s*:?)\s+([^,.!?।;\n]+?)(?=\s+है|[,.!?।;\n]|$)|that['’]s in\s+([^,.!?।;\n]+)|(?:हम|मैं)\s+([^,.!?।;\n]+?)\s+में\s+(?:रहते हैं|रहती हूँ|रहता हूँ)/iu,
  land: /((?:my|our) family (?:does not own|owns) cultivable land|मेरे परिवार के नाम खेती की ज़मीन (?:नहीं )?है)/iu,
  connection: /((?:my|our) household (?:does not have|has)(?: an?)? LPG connection|मेरे घर में एलपीजी कनेक्शन (?:नहीं )?है)/iu,
  household: /(?:household adults seeking work|काम चाहने वाले वयस्क)\s*:\s*([^.!?।;\n]+)/iu,
  occupation: /(?:i work as|my trade is|(?:occupation|trade)\s*:|काम\s*:|व्यवसाय\s*:)\s*([^,.!?।;\n]+)/iu,
  need: /(?:i (?:need|want|would like)|i['’]d like|assistance\s*:)\s+([^,.!?।;\n]+)|मुझे\s+([^,.!?।;\n]+?)\s+चाहिए/iu,
}

const informalName = /(?:^|[.;।]\s*)(?:i(?: am|['’]m)\s+([\p{L}\p{M}'’-]+(?:\s+[\p{L}\p{M}'’-]+){0,3})(?=[.;।!?]|$)|मैं\s+([\p{L}\p{M}'’-]+(?:\s+[\p{L}\p{M}'’-]+){0,3})\s+(?:हूँ|हूं)(?=[.;।!?]|$))/iu
const nameContext = /^(?:from|applying|seeking|looking|living|registered|calling|over|under)\b|\b(?:from|applying|work|live|worker|help|farm|old)\b|(?:^|\s)(?:से|में|लिए|रहती|रहता|काम|चाहती|चाहता)(?=\s|$)/iu
const locationFields = new Set(['name', 'village', 'district', 'state'])

function cleanCandidate(key, value) {
  const trimmed = value?.trim().replace(/^मैं\s+/u, '').replace(/\s+(?:हूँ|हूं|हैं)$/u, '')
  if (!trimmed || !/\p{L}/u.test(trimmed) || trimmed.length > 180 || trimmed.includes(aadhaarMask)) return null
  if (locationFields.has(key) && (labelInValue.test(trimmed) || /\p{Nd}/u.test(trimmed) ||
      /\s+(?:ज़िले|जिले)\s+से|\s+(?:रहता|रहती|रहते)\s/u.test(trimmed))) return null
  return trimmed
}

export function interpret(text, previous, awaiting, origin) {
  const values = { ...previous }
  const input = redact(text.normalize('NFC')).trim()
  const asksForAddress = ['village', 'district', 'state'].includes(awaiting)
  if (asksForAddress && isLocationQuestion(input)) return values
  const locationReply = readLocationReply(input, awaiting, previous.village?.value)
  if (locationReply) {
    for (const [key, value] of Object.entries(locationReply)) values[key] = { value, origin }
    return values
  }
  const segmented = input.replace(fieldBoundary, '; ').replace(/\s*,?\s*(?:\band|और)\s*;\s*/giu, '; ')
  const narrativeAddress = findAddressInNarrative(segmented)
  let recognized = false
  for (const [field, pattern] of Object.entries(patterns)) {
    const matches = [...segmented.matchAll(new RegExp(pattern.source, pattern.flags + 'g'))]
    const match = matches.at(-1)
    const informal = field === 'name' && !match ? segmented.match(informalName) : null
    const extracted = (match ?? informal)?.slice(1).find(part => part !== undefined)
    const address = narrativeAddress[field]
    // The normal parser may capture only the start of a paired location.
    // Keep later explicit fields, such as a district correction at the end.
    const sameClause = match && address && !/[.;!?।\n]/u.test(segmented.slice(address.offset, match.index))
    const candidate = address && (!match || match.index <= address.offset || sameClause) ? address.value : extracted
    const value = informal && nameContext.test(candidate) ? null : cleanCandidate(field, candidate)
    if (value) {
      values[field] = { value, origin }
      recognized = true
    } else if (match && locationFields.has(field)) {
      delete values[field]
      recognized = true
    }
  }
  if (!recognized && ['land', 'connection'].includes(awaiting) &&
      /^(yes|no|हाँ|हां|नहीं)[.!।]?$/iu.test(input)) {
    values[awaiting] = { value: input, origin }
    return values
  }
  if (!recognized && awaiting === 'household' && /\p{L}/u.test(input) && /\b\d{2,3}\b|[०-९]{2,3}/u.test(input) && input.length <= 180) {
    values.household = { value: input, origin }
    return values
  }
  if (!recognized && asksForAddress) {
    const short = readShortPlace(input)
    if (short) values[awaiting] = { value: short, origin }
    return values
  }
  if (!recognized && awaiting && /^[\p{L}\p{M}][\p{L}\p{M}'’ -]{0,44}$/u.test(input)) {
    const titleCase = /^[\p{Lu}]/u.test(input) && !/^(I|We|Yes|No|Can|Could|Please|Hello|Hi|Thanks|Not)\b/u.test(input)
    const shortHindi = /^[\p{Script=Devanagari}\p{M}]+(?: [\p{Script=Devanagari}\p{M}]+){1,3}$/u.test(input) && !/^(मैं|मुझे|मेरे|नहीं|क्या|ठीक|पता)\s/u.test(input)
    const singleWord = !input.includes(' ') && !/^(yes|no|okay|sure|हाँ|नहीं|ठीक)$/iu.test(input)
    if (['need', 'occupation'].includes(awaiting) || (awaiting === 'name' && (titleCase || shortHindi || singleWord))) {
      values[awaiting] = { value: input, origin }
    }
  }
  return values
}

export function applicationFields(service) {
  return service ? ['need', 'name', 'village', 'district', 'state', services[service].field] : ['name', 'district', 'village', 'need']
}

export function nextQuestion(values, service) {
  if (service) return applicationFields(service).find(field => !values[field]?.value.trim())
  if (!values.need?.value.trim()) return 'need'
  const priorities = values.village ? ['district', 'name'] : ['village', 'district', 'name']
  return priorities.find(field => !values[field]?.value.trim())
}


export function captureMessage(message, memory, localeIndex) {
  const text = redact(message.trim())
  const serviceId = memory.serviceId ?? findService(text)
  const values = interpret(text, memory.values, memory.question ?? 'need', 'conversation')
  if (serviceId) {
    for (const [key, value] of Object.entries(readOptionalDetails(text))) values[key] = { value, origin: 'conversation' }
    values.need = { value: services[serviceId].objective[localeIndex], origin: 'objective' }
    const address = findLocationPair(values.village?.value, values.district?.value)
    if (address && (!values.state || values.state.origin === 'location directory')) {
      values.state = { value: address.state[localeIndex], origin: 'location directory' }
    } else if (!address && values.state?.origin === 'location directory') {
      delete values.state
    }
  }
  return { text, serviceId, values }
}
