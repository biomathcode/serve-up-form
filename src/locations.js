// A verified locality pair. The index deliberately leaves similar place names unresolved.
const locations = [{
  village: ['मांगरोला', 'माँगरोला', 'मांग्रोला', 'मंगरोला', 'Mangrola', 'Mangarola'],
  district: ['देवास', 'Dewas', 'Devas'],
  state: ['Madhya Pradesh', 'मध्य प्रदेश', 'மத்தியப் பிரதேசம்', 'మధ్యప్రదేశ్'],
  source: 'https://censusindia.gov.in/nada/index.php/catalog/6628',
}]

const normalize = text => text?.normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' ')
const matches = (text, aliases) => aliases.some(alias => normalize(alias) === normalize(text))
const placeName = /^[\p{L}\p{M}][\p{L}\p{M}'’-]*(?:\s+[\p{L}\p{M}'’-]+){0,3}$/u
const nonLocation = /(?:^|\s)(?:no|yes|not|unknown|please|help|don't|don’t|which|what|where|sorry|thanks|okay|apply|need|want|do|you|in|from|हाँ|हां|नहीं|पता|मालूम|बताइए|किस|कौन|क्या|ஆம்|இல்லை|தெரியாது|எந்த|எங்கே|என்ன|అవును|కాదు|తెలియదు|ఏ|ఎక్కడ|ఏమి)(?=\s|$)/iu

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
  return /^(?:which|what|where)\b[^.!।]{0,85}\b(?:district|village|town|state)\b|^(?:आप\s+)?(?:किस|कौन|क्या)[^.!।?]{0,70}(?:ज़िल|जिल|गाँव|गांव|शहर|राज्य)|^(?:நீங்கள்\s+)?(?:எந்த|என்ன)[^.!।?]{0,70}(?:மாவட்ட|கிராம|நகர|ஊர்|மாநில)|^(?:మీరు\s+)?(?:ఏ|ఎక్కడ)[^.!।?]{0,70}(?:జిల్లా|గ్రామ|పట్టణ|ఊరు|రాష్ట్ర)/iu.test(text.trim())
}

const addressLead = /^(?:(?:my\s+)?(?:village|town)(?:\s+is|\s*[:：])|i(?:\s+am|['’]m)\s+from|i\s+live\s+in|मेरा\s+(?:गाँव|गांव|शहर)|मैं|என்\s+(?:கிராமம்|ஊர்|நகரம்)|நான்|మా\s+(?:గ్రామం|ఊరు|పట్టణం)|నా\s+(?:గ్రామం|పట్టణం)|నేను)\s+/iu

export function findAddressInNarrative(text) {
  const result = {}
  for (const segment of text.matchAll(/[^.;!?।\n]+/gu)) {
    const clause = segment[0].trim().replace(/[,،]\s*$/u, '')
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
    .replace(/^(?:मेरा\s+(?:गाँव|गांव|शहर)(?:\s+का\s+नाम)?|मैं|என்\s+(?:கிராமம்|ஊர்|நகரம்)|நான்|మా\s+(?:గ్రామం|ఊరు|పట్టణం)|నా\s+(?:గ్రామం|పట్టణం)|నేను|(?:my\s+)?(?:village|town)(?:\s+is|\s*[:：])|i(?: am|['’]m)\s+from|i live in)\s*:?\s+/iu, '')
    .replace(/\s+(?:से\s+(?:(?:आता|आती)\s+)?(?:हूँ|हूं)|में\s+रहता\s+हूँ|में\s+रहती\s+हूँ|இல்\s+வசிக்கிறேன்|லிருந்து\s+வருகிறேன்|లో\s+నివసిస్తున్నాను|నుండి\s+వస్తున్నాను)[.!?।]?$/u, '')
    .replace(/[.!?।]+$/u, '')
  const fields = address.split(/\s*[,،;]\s*/u)
  if (fields.length === 3 && indianStatesAndUTs.some(names => matches(fields[2], names))) {
    const [village, district, state] = fields
    if (readShortPlace(village) && readShortPlace(district) && normalize(village) !== normalize(district)) {
      return { village, district, state }
    }
  }
  if (fields.length === 2) {
    const [village, district] = fields.map(value => value
      .replace(/^(?:गाँव|गांव|village|ज़िला|जिला|district|கிராமம்|ஊர்|நகரம்|மாவட்டம்|గ్రామం|ఊరు|పట్టణం|జిల్లా)\s*[:：]?\s+/iu, '')
      .replace(/\s+(?:ज़िला|जिला|ज़िले|जिले|district|है|மாவட்டம்|ஜில்லா|జిల్లా)$/iu, '')
      .trim())
    const districtAndState = locations.find(location => matches(village, location.district) && matches(district, location.state))
    if (districtAndState) return { district: village, state: district }
    if (placeName.test(village) && placeName.test(district) && !nonLocation.test(village) &&
        !nonLocation.test(district) && normalize(village) !== normalize(district) &&
        (awaiting === 'village' || normalize(village) === normalize(previousVillage) || findLocationPair(village, district))) {
      return { village, district }
    }
  }
  // A spoken three-part address may arrive without punctuation. Only split
  // at a known district followed by its state, preserving the supplied village.
  if (fields.length === 1) {
    for (const location of locations) {
      for (const state of location.state) {
        for (const district of location.district) {
          const suffix = ' ' + district + ' ' + state
          if (!normalize(address).endsWith(' ' + normalize(district + ' ' + state))) continue
          const village = readShortPlace(address.slice(0, -suffix.length))
          if (village) return { village, district, state }
        }
      }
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
  const typeSuffix = awaiting === 'district' ? /\s+(?:district|ज़िला|जिला|ज़िले|जिले|மாவட்டம்|జిల్లా)$/iu :
    awaiting === 'state' ? /\s+(?:state|राज्य|மாநிலம்|రాష్ట్రం)$/iu : /\s+(?:village|गाँव|गांव|கிராமம்|ஊர்|గ్రామం|ఊరు)$/iu
  const suffixRemoved = address.replace(typeSuffix, '')
  const short = readShortPlace(suffixRemoved)
  if (short && awaiting === 'village' && isKnownDistrict(short)) return { district: short }
  if (short && (suffixRemoved !== address || /^(?:i live in |i(?: am|['’]m) from )/iu.test(text))) {
    return { [awaiting]: short }
  }
  return null
}

export const indianStatesAndUTs = [
  ['Andhra Pradesh', 'आंध्र प्रदेश', 'ஆந்திரப் பிரதேசம்', 'ఆంధ్రప్రదేశ్'],
  ['Arunachal Pradesh', 'अरुणाचल प्रदेश', 'அருணாச்சலப் பிரதேசம்', 'అరుణాచల్ ప్రదేశ్'],
  ['Assam', 'असम', 'அசாம்', 'అస్సాం'],
  ['Bihar', 'बिहार', 'பீகார்', 'బీహార్'],
  ['Chhattisgarh', 'छत्तीसगढ़', 'சத்தீஸ்கர்', 'ఛత్తీస్‌గఢ్'],
  ['Goa', 'गोवा', 'கோவா', 'గోవా'],
  ['Gujarat', 'गुजरात', 'குஜராத்', 'గుజరాత్'],
  ['Haryana', 'हरियाणा', 'ஹரியானா', 'హర్యానా'],
  ['Himachal Pradesh', 'हिमाचल प्रदेश', 'இமாச்சலப் பிரதேசம்', 'హిమాచల్ ప్రదేశ్'],
  ['Jharkhand', 'झारखंड', 'ஜார்க்கண்ட்', 'జార్ఖండ్'],
  ['Karnataka', 'कर्नाटक', 'கர்நாடகா', 'కర్ణాటక'],
  ['Kerala', 'केरल', 'கேரளா', 'కేరళ'],
  ['Madhya Pradesh', 'मध्य प्रदेश', 'மத்தியப் பிரதேசம்', 'మధ్యప్రదేశ్'],
  ['Maharashtra', 'महाराष्ट्र', 'மகாராஷ்டிரா', 'మహారాష్ట్ర'],
  ['Manipur', 'मणिपुर', 'மணிப்பூர்', 'మణిపూర్'],
  ['Meghalaya', 'मेघालय', 'மேகாலயா', 'మేఘాలయ'],
  ['Mizoram', 'मिज़ोरम', 'மிசோரம்', 'మిజోరం'],
  ['Nagaland', 'नागालैंड', 'நாகாலாந்து', 'నాగాలాండ్'],
  ['Odisha', 'ओडिशा', 'ஒடிசா', 'ఒడిశా'],
  ['Punjab', 'पंजाब', 'பஞ்சாப்', 'పంజాబ్'],
  ['Rajasthan', 'राजस्थान', 'ராஜஸ்தான்', 'రాజస్థాన్'],
  ['Sikkim', 'सिक्किम', 'சிக்கிம்', 'సిక్కిం'],
  ['Tamil Nadu', 'तमिलनाडु', 'தமிழ்நாடு', 'తమిళనాడు'],
  ['Telangana', 'तेलंगाना', 'தெலங்கானா', 'తెలంగాణ'],
  ['Tripura', 'त्रिपुरा', 'திரிபுரா', 'త్రిపుర'],
  ['Uttar Pradesh', 'उत्तर प्रदेश', 'உத்தரப் பிரதேசம்', 'ఉత్తరప్రదేశ్'],
  ['Uttarakhand', 'उत्तराखंड', 'உத்தராகண்ட்', 'ఉత్తరాఖండ్'],
  ['West Bengal', 'पश्चिम बंगाल', 'மேற்கு வங்காளம்', 'పశ్చిమ బెంగాల్'],
  ['Andaman and Nicobar Islands', 'अंडमान और निकोबार द्वीप समूह', 'அந்தமான் நிக்கோபார் தீவுகள்', 'అండమాన్ మరియు నికోబార్ దీవులు'],
  ['Chandigarh', 'चंडीगढ़', 'சண்டிகர்', 'చండీగఢ్'],
  ['Dadra and Nagar Haveli and Daman and Diu', 'दादरा और नगर हवेली और दमन और दीव', 'தாத்ரா & நகர் ஹவேலி மற்றும் தாமன் & தியு', 'దాద్రా & నగర్ హవేలీ మరియు డామన్ & డయ్యూ'],
  ['Delhi', 'दिल्ली', 'டெல்லி', 'ఢిల్లీ'],
  ['Jammu and Kashmir', 'जम्मू और कश्मीर', 'ஜம்மு காஷ்மீர்', 'జమ్మూ కాశ్మీర్'],
  ['Ladakh', 'लद्दाख', 'லடாக்', 'లడఖ్'],
  ['Lakshadweep', 'लक्षद्वीप', 'லட்சத்தீவு', 'లక్షద్వీప్'],
  ['Puducherry', 'पुदुचेरी', 'புதுச்சேரி', 'పుదుచ్చేరి'],
]
