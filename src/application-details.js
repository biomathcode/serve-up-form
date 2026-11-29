const yesNo = [
  ['Available', 'उपलब्ध है'],
  ['Need to arrange', 'तैयार करना है'],
  ['Unsure', 'पता नहीं'],
]

export const details = {
  pin: { labels: ['Postal PIN code', 'पिन कोड'], digits: true },
  localAuthority: { labels: ['Gram Panchayat or municipality', 'ग्राम पंचायत या नगर निकाय'] },
  landRecord: { labels: ['Cultivable land record', 'खेती की ज़मीन का रिकॉर्ड'], options: yesNo },
  familyProof: { labels: ['Family composition proof', 'परिवार के सदस्यों का प्रमाण'], options: yesNo },
  addressProof: { labels: ['Current address proof', 'मौजूदा पते का प्रमाण'], options: yesNo },
  jobCard: { labels: ['Existing rural job card', 'मौजूदा ग्रामीण जॉब कार्ड'], options: [
    ['No existing card', 'पहले से कार्ड नहीं है'],
    ['Existing card with e-KYC complete', 'मौजूदा कार्ड की ई-केवाईसी पूरी है'],
    ['Existing card with e-KYC pending', 'मौजूदा कार्ड की ई-केवाईसी बाकी है'],
    ['Unsure', 'पता नहीं'],
  ] },
  registrationChannel: { labels: ['Preferred registration channel', 'पंजीकरण का पसंदीदा माध्यम'], options: [
    ['Official portal', 'आधिकारिक पोर्टल'],
    ['Assisted registration centre', 'सहायता पंजीकरण केंद्र'],
  ] },
  tradeSupport: { labels: ['Support you want to discuss', 'किस सहायता की जानकारी चाहिए'], options: [
    ['Training', 'प्रशिक्षण'], ['Toolkit', 'औज़ारों की सहायता'], ['Both', 'दोनों'], ['Unsure', 'पता नहीं'],
  ] },
}

const specific = {
  kisan: ['landRecord'],
  ujjwala: ['familyProof', 'addressProof'],
  rural: ['jobCard'],
  eshram: ['registrationChannel'],
  vishwakarma: ['tradeSupport'],
}

export function optionalFields(service) {
  return service ? ['pin', 'localAuthority', ...specific[service]] : []
}

export function normalizeDigits(text) {
  return text.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966))
}

export function readOptionalDetails(text) {
  const pin = text.match(/(?:\b(?:postal\s+)?pin(?:\s*code)?\b|पिन(?:\s*कोड)?)\s*(?:is\s+|है\s+|[:：=-]\s*)?([0-9०-९]{6})(?!\p{Nd})/iu)
  const authority = text.match(/(?:\bgram panchayat\b|\bmunicipality\b|ग्राम पंचायत|नगर निकाय)\s*[:：]\s*([\p{L}\p{M}][\p{L}\p{M}'’ -]{0,69})(?=\s*[,.;!।\n]|$)/iu)
  return {
    ...(pin && { pin: normalizeDigits(pin[1]) }),
    ...(authority && { localAuthority: authority[1].trim() }),
  }
}
