// A verified locality pair. The index deliberately leaves similar place names unresolved.
const locations = [{
  village: ['मांगरोला', 'माँगरोला', 'मांग्रोला', 'मंगरोला', 'Mangrola', 'Mangarola'],
  district: ['देवास', 'Dewas', 'Devas'],
  state: ['Madhya Pradesh', 'मध्य प्रदेश'],
  source: 'https://censusindia.gov.in/nada/index.php/catalog/6628',
}]

const normalize = text => text?.normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' ')
const matches = (text, aliases) => aliases.some(alias => normalize(alias) === normalize(text))
const placeName = /^[\p{L}\p{M}][\p{L}\p{M}'’-]*(?:\s+[\p{L}\p{M}'’-]+){0,3}$/u
const nonLocation = /(?:^|\s)(?:no|yes|not|unknown|please|help|don't|don’t|which|what|where|sorry|thanks|okay|apply|need|want|do|you|in|from|हाँ|हां|नहीं|पता|मालूम|बताइए|किस|कौन|क्या)(?=\s|$)/iu

export function findLocationPair(village, district) {
  return locations.find(location => matches(village, location.village) && matches(district, location.district))
}

export function isKnownDistrict(text) {
  return locations.some(location => matches(text, location.district))
}

export function readShortPlace(text) {
  const answer = text.trim().replace(/[.!।]+$/u, '').trim()
  return placeName.test(answer) && !nonLocation.test(answer) ? answer : null
}

export function isLocationQuestion(text) {
  return /^(?:which|what|where)\b[^.!।]{0,85}\b(?:district|village|town|state)\b|^(?:आप\s+)?(?:किस|कौन|क्या)[^.!।?]{0,70}(?:ज़िल|जिल|गाँव|गांव|शहर|राज्य)/iu.test(text.trim())
}

const addressLead = /^(?:(?:my\s+)?(?:village|town)(?:\s+is|\s*[:：])|i(?:\s+am|['’]m)\s+from|i\s+live\s+in|मेरा\s+(?:गाँव|गांव|शहर)|मैं)\s+/iu

export function findAddressInNarrative(text) {
  const result = {}
  for (const segment of text.matchAll(/[^.;!?।\n]+/gu)) {
    const clause = segment[0].trim()
    const address = readLocationReply(clause, 'village')
    if (!address) continue
    // Bare mentions must match the directory. First-person address clauses
    // can supply an unverified pair without implying that the state is known.
    if (!addressLead.test(clause) && !findLocationPair(address.village, address.district)) continue
    for (const [key, value] of Object.entries(address)) result[key] = { value, offset: segment.index }
  }
  return result
}

export function readLocationReply(text, awaiting, previousVillage) {
  if (!['village', 'district', 'state'].includes(awaiting)) return null
  const address = text.normalize('NFC').trim().replace(/\s+/gu, ' ')
    .replace(/^(?:मेरा\s+(?:गाँव|गांव|शहर)(?:\s+का\s+नाम)?|मैं|(?:my\s+)?(?:village|town)(?:\s+is|\s*[:：])|i(?: am|['’]m)\s+from|i live in)\s*:?\s+/iu, '')
    .replace(/\s+(?:से\s+(?:हूँ|हूं)|में\s+रहता\s+हूँ|में\s+रहती\s+हूँ)[.!?।]?$/u, '')
    .replace(/[.!?।]+$/u, '')
  const fields = address.split(/\s*[,،;]\s*/u)
  if (fields.length === 2) {
    const [village, district] = fields.map(value => value
      .replace(/^(?:गाँव|गांव|village|ज़िला|जिला|district)\s*[:：]?\s+/iu, '')
      .replace(/\s+(?:ज़िला|जिला|ज़िले|जिले|district|है)$/iu, '')
      .trim())
    const districtAndState = locations.find(location => matches(village, location.district) && matches(district, location.state))
    if (districtAndState) return { district: village, state: district }
    if (placeName.test(village) && placeName.test(district) && !nonLocation.test(village) &&
        !nonLocation.test(district) && normalize(village) !== normalize(district) &&
        (awaiting === 'village' || normalize(village) === normalize(previousVillage) || findLocationPair(village, district))) {
      return { village, district }
    }
  }
  // Some speech engines omit the comma. Split only when both parts match the same record.
  for (const location of locations) {
    for (const village of location.village) {
      for (const district of location.district) {
        if (normalize(address) === normalize(village + ' ' + district)) return { village: address.slice(0, village.length).trim(), district: address.slice(village.length).trim() }
      }
    }
  }
  const typeSuffix = awaiting === 'district' ? /\s+(?:district|ज़िला|जिला|ज़िले|जिले)$/iu :
    awaiting === 'state' ? /\s+(?:state|राज्य)$/iu : /\s+(?:village|गाँव|गांव)$/iu
  const suffixRemoved = address.replace(typeSuffix, '')
  const short = readShortPlace(suffixRemoved)
  if (short && awaiting === 'village' && isKnownDistrict(short)) return { district: short }
  if (short && (suffixRemoved !== address || /^(?:i live in |i(?: am|['’]m) from )/iu.test(text))) {
    return { [awaiting]: short }
  }
  return null
}
