import { checkAadhaar } from './aadhaar.js'

const yesNo = [
  ['Available', 'उपलब्ध है', 'உள்ளது', 'అందుబాటులో ఉంది'],
  ['Need to arrange', 'तैयार करना है', 'ஏற்பாடு செய்ய வேண்டும்', 'ఏర్పాటు చేయాలి'],
  ['Unsure', 'पता नहीं', 'உறுதியாகத் தெரியவில்லை', 'ఖచ్చితంగా తెలియదు'],
]

export const details = {
  // Address & local details
  pin: {
    section: 'address',
    labels: ['Postal PIN code', 'पिन कोड', 'அஞ்சல் குறியீடு (PIN)', 'పోస్టల్ పిన్ కోడ్'],
    digits: true,
    maxLength: 6,
    inputMode: 'numeric',
    placeholder: '466001',
  },
  localAuthority: {
    section: 'address',
    labels: ['Gram Panchayat or municipality', 'ग्राम पंचायत या नगर निकाय', 'கிராம ஊராட்சி அல்லது நகராட்சி', 'గ్రామ పంచాయతీ లేదా మున్సిపాలిటీ'],
    maxLength: 70,
  },
  streetAddress: {
    section: 'address',
    labels: ['House / Door no. & street', 'मकान नंबर और गली / मोहल्ला', 'வீட்டு எண் & தெரு', 'ఇంటి నంబర్ & వీధి'],
    maxLength: 100,
  },
  subdistrict: {
    section: 'address',
    labels: ['Block / Tehsil / Taluk / Mandal', 'ब्लॉक / तहसील / तालुका / मंडल', 'வட்டம் / தாலுகா', 'బ్లాక్ / తహసీల్ / మండలం'],
    maxLength: 70,
  },

  // Personal details
  guardianName: {
    section: 'personal',
    labels: ['Father / Mother / Spouse name', 'पिता / माता / जीवनसाथी का नाम', 'தந்தை / தாய் / துணைவர் பெயர்', 'తండ్రి / తల్లి / జీవిత భాగస్వామి పేరు'],
    maxLength: 80,
  },
  dob: {
    section: 'personal',
    labels: ['Date of birth or age', 'जन्म तिथि या उम्र', 'பிறந்த தேதி அல்லது வயது', 'పుట్టిన తేదీ లేదా వయసు'],
    maxLength: 32,
    placeholder: 'DD/MM/YYYY',
  },
  gender: {
    section: 'personal',
    labels: ['Gender', 'लिंग', 'பாலினம்', 'లింగం'],
    options: [
      ['Female', 'महिला', 'பெண்', 'స్త్రీ'],
      ['Male', 'पुरुष', 'ஆண்', 'పురుషుడు'],
      ['Other / Transgender', 'अन्य / ट्रांसजेंडर', 'மற்றவை / திருநங்கை', 'ఇతరులు / ట్రాన్స్‌జెండర్'],
    ],
  },
  mobile: {
    section: 'personal',
    labels: ['Mobile number', 'मोबाइल नंबर', 'மொபைல் எண்', 'మొబైల్ నంబర్'],
    inputMode: 'tel',
    maxLength: 10,
    placeholder: '9876543210',
  },
  email: {
    section: 'personal',
    labels: ['Email address', 'ईमेल पता', 'மின்னஞ்சல் முகவரி', 'ఇమెయిల్ చిరునామా'],
    inputMode: 'email',
    maxLength: 80,
    placeholder: 'name@example.in',
  },
  category: {
    section: 'personal',
    labels: ['Social category', 'सामाजिक वर्ग', 'சமூகப் பிரிவு', 'సామాజిక వర్గం'],
    options: [
      ['General', 'सामान्य (General)', 'பொது (General)', 'జనరల్ (General)'],
      ['OBC', 'ओबीसी (OBC)', 'பிற்படுத்தப்பட்டோர் (OBC)', 'ఓబీసీ (OBC)'],
      ['SC', 'अनुसूचित जाति (SC)', 'பட்டியல் சாதி (SC)', 'ఎస్సీ (SC)'],
      ['ST', 'अनुसूचित जनजाति (ST)', 'பழங்குடியினர் (ST)', 'ఎస్టీ (ST)'],
      ['EWS', 'ईडब्ल्यूएस (EWS)', 'பொருளாதார நலிந்த பிரிவு (EWS)', 'ఈడబ్ల్యూఎస్ (EWS)'],
    ],
  },
  maritalStatus: {
    section: 'personal',
    labels: ['Marital status', 'वैवाहिक स्थिति', 'திருமண நிலை', 'వైవాహిక స్థితి'],
    options: [
      ['Married', 'विवाहित', 'திருமணமானவர்', 'వివాహితులు'],
      ['Unmarried', 'अविवाहित', 'திருமணமாகாதவர்', 'అవివాహితులు'],
      ['Widowed', 'विधवा / विधुर', 'விதவை / விதவர்', 'వితంతువు'],
      ['Divorced / Separated', 'तलाकशुदा / अलग', 'விவாகரத்து / பிரிந்தவர்', 'విడాకులు / వేరుగా'],
    ],
  },
  annualIncome: {
    section: 'personal',
    labels: ['Annual household income', 'वार्षिक पारिवारिक आय', 'குடும்ப ஆண்டு வருமானம்', 'కుటుంబ వార్షిక ఆదాయం'],
    maxLength: 40,
    placeholder: '₹80,000',
  },

  // Aadhaar & Identity details
  aadhaarMasked: {
    section: 'identity',
    labels: ['Aadhaar number (masked / status)', 'आधार नंबर (मास्क / स्थिति)', 'ஆதார் எண் (மறைக்கப்பட்டது / நிலை)', 'ఆధార్ నంబర్ (మాస్క్ / స్థితి)'],
    readOnlySummary: true,
    maxLength: 48,
  },
  aadhaarName: {
    section: 'identity',
    labels: ['Name as on Aadhaar', 'आधार कार्ड पर लिखा नाम', 'ஆதார் அட்டையில் உள்ள பெயர்', 'ఆధార్ కార్డులోని పేరు'],
    maxLength: 80,
  },
  aadhaarMobileLinked: {
    section: 'identity',
    labels: ['Aadhaar-linked mobile', 'आधार से जुड़ा मोबाइल', 'ஆதாருடன் இணைக்கப்பட்ட மொபைல்', 'ఆధార్‌తో లింక్ చేసిన మొబైల్'],
    options: [
      ['Linked (OTP ready)', 'जुड़ा है (OTP संभव)', 'இணைக்கப்பட்டது (OTP தயார்)', 'లింక్ అయింది (OTP సిద్ధం)'],
      ['Not linked (CSC biometric needed)', 'जुड़ा नहीं है (CSC बायोमेट्रिक)', 'இணைக்கப்படவில்லை (CSC பயோமெட்ரிக்)', 'లింక్ కాలేదు (CSC బయోమెట్రిక్)'],
      ['Unsure', 'पता नहीं', 'உறுதியாகத் தெரியவில்லை', 'ఖచ్చితంగా తెలియదు'],
    ],
  },
  pan: {
    section: 'identity',
    labels: ['PAN number', 'पैन नंबर', 'பான் எண் (PAN)', 'పాన్ నంబర్ (PAN)'],
    maxLength: 10,
    uppercase: true,
    placeholder: 'ABCDE1234F',
  },
  rationCard: {
    section: 'identity',
    labels: ['Ration card no. / type', 'राशन कार्ड नंबर / प्रकार', 'ரேஷன் கார்டு எண் / வகை', 'రేషన్ కార్డు నంబర్ / రకం'],
    maxLength: 40,
  },
  voterId: {
    section: 'identity',
    labels: ['Voter ID (EPIC)', 'वोटर आईडी (EPIC)', 'வாக்காளர் அடையாள எண் (EPIC)', 'ఓటర్ ఐడి (EPIC)'],
    maxLength: 20,
    uppercase: true,
  },

  // Bank details
  bankAccount: {
    section: 'bank',
    labels: ['Bank account number', 'बैंक खाता संख्या', 'வங்கிக் கணக்கு எண்', 'బ్యాంక్ ఖాతా నంబర్'],
    inputMode: 'numeric',
    maxLength: 20,
    sensitive: true,
  },
  ifsc: {
    section: 'bank',
    labels: ['Bank IFSC code', 'बैंक IFSC कोड', 'வங்கி IFSC குறியீடு', 'బ్యాంక్ IFSC కోడ్'],
    maxLength: 11,
    uppercase: true,
    placeholder: 'SBIN0001234',
  },
  bankName: {
    section: 'bank',
    labels: ['Bank & branch name', 'बैंक और शाखा का नाम', 'வங்கி & கிளை பெயர்', 'బ్యాంక్ & శాఖ పేరు'],
    maxLength: 80,
  },

  // Scheme-specific supporting documents / choices
  landRecord: {
    section: 'scheme',
    labels: ['Cultivable land record', 'खेती की ज़मीन का रिकॉर्ड', 'விவசாய நில ஆவணம்', 'వ్యవసాయ భూమి రికార్డు'],
    options: yesNo,
  },
  familyProof: {
    section: 'scheme',
    labels: ['Family composition proof', 'परिवार के सदस्यों का प्रमाण', 'குடும்ப உறுப்பினர் சான்று', 'కుటుంబ సభ్యుల రుజువు'],
    options: yesNo,
  },
  addressProof: {
    section: 'scheme',
    labels: ['Current address proof', 'मौजूदा पते का प्रमाण', 'தற்போதைய முகவரி சான்று', 'ప్రస్తుత చిరునామా రుజువు'],
    options: yesNo,
  },
  jobCard: {
    section: 'scheme',
    labels: ['Existing rural job card', 'मौजूदा ग्रामीण जॉब कार्ड', 'தற்போதுள்ள கிராமப்புற வேலை அட்டை', 'ప్రస్తుత గ్రామీణ జాబ్ కార్డ్'],
    options: [
      ['No existing card', 'पहले से कार्ड नहीं है', 'ஏற்கனவே அட்டை இல்லை', 'ఇప్పటికే కార్డ్ లేదు'],
      ['Existing card with e-KYC complete', 'मौजूदा कार्ड की ई-केवाईसी पूरी है', 'e-KYC முடிந்த அட்டை உள்ளது', 'e-KYC పూర్తయిన కార్డ్ ఉంది'],
      ['Existing card with e-KYC pending', 'मौजूदा कार्ड की ई-केवाईसी बाकी है', 'e-KYC நிலுவையில் உள்ள அட்டை உள்ளது', 'e-KYC పెండింగ్‌లో ఉన్న కార్డ్ ఉంది'],
      ['Unsure', 'पता नहीं', 'உறுதியாகத் தெரியவில்லை', 'ఖచ్చితంగా తెలియదు'],
    ],
  },
  registrationChannel: {
    section: 'scheme',
    labels: ['Preferred registration channel', 'पंजीकरण का पसंदीदा माध्यम', 'விரும்பும் பதிவு முறை', 'నమోదుకు ఇష్టపడే మాధ్యమం'],
    options: [
      ['Official portal', 'आधिकारिक पोर्टल', 'அதிகாரப்பூர்வ இணையதளம்', 'అధికారిక పోర్టల్'],
      ['Assisted registration centre', 'सहायता पंजीकरण केंद्र', 'உதவிப் பதிவு மையம்', 'సహాయక నమోదు కేంద్రం'],
    ],
  },
  tradeSupport: {
    section: 'scheme',
    labels: ['Support you want to discuss', 'किस सहायता की जानकारी चाहिए', 'நீங்கள் பேச விரும்பும் உதவி', 'మీరు చర్చించాలనుకునే సహాయం'],
    options: [
      ['Training', 'प्रशिक्षण', 'பயிற்சி', 'శిక్షణ'],
      ['Toolkit', 'औज़ारों की सहायता', 'கருவித் தொகுப்பு', 'టూల్‌కిట్'],
      ['Both', 'दोनों', 'இரண்டும்', 'రెండూ'],
      ['Unsure', 'पता नहीं', 'உறுதியாகத் தெரியவில்லை', 'ఖచ్చితంగా తెలియదు'],
    ],
  },
  incomeCertificate: {
    section: 'scheme',
    labels: ['Income / BPL certificate', 'आय / बीपीएल प्रमाण पत्र', 'வருமானம் / வறுமைக் கோட்டுச் சான்றிதழ்', 'ఆదాయ / BPL సర్టిఫికేట్'],
    options: yesNo,
  },
  casteCertificate: {
    section: 'scheme',
    labels: ['Caste / category certificate', 'जाति / वर्ग प्रमाण पत्र', 'சாதிச் சான்றிதழ்', 'కుల ధృవీకరణ పత్రం'],
    options: yesNo,
  },
  ageOrDisabilityProof: {
    section: 'scheme',
    labels: ['Age / Widow / UDID proof', 'आयु / मृत्यु / UDID प्रमाण', 'வயது / விதவை / UDID சான்று', 'వయసు / వితంతు / UDID రుజువు'],
    options: yesNo,
  },
  electricityBill: {
    section: 'scheme',
    labels: ['Latest electricity bill', 'ताज़ा बिजली बिल', 'சமீபத்திய மின் கட்டண ரசீது', 'తాజా కరెంట్ బిల్లు'],
    options: yesNo,
  },
  propertyProof: {
    section: 'scheme',
    labels: ['House / roof ownership proof', 'मकान / छत स्वामित्व प्रमाण', 'வீடு / கூரை உரிமைச் சான்று', 'ఇల్లు / పైకప్పు యాజమాన్య రుజువు'],
    options: yesNo,
  },
  birthCertificate: {
    section: 'scheme',
    labels: ['Birth certificate / MCP card', 'जन्म प्रमाण पत्र / MCP कार्ड', 'பிறப்புச் சான்றிதழ் / MCP அட்டை', 'జనన ధృవీకరణ / MCP కార్డు'],
    options: yesNo,
  },
  bonafideCertificate: {
    section: 'scheme',
    labels: ['Bonafide & marksheet', 'बोनाफाइड व अंकतालिका', 'கல்வி நிறுவன சான்று & மதிப்பெண் பட்டியல்', 'బోనఫైడ్ & మార్కుల జాబితా'],
    options: yesNo,
  },
  vendingCertificate: {
    section: 'scheme',
    labels: ['Vending ID / LoR letter', 'वेंडिंग आईडी / LoR पत्र', 'வியாபார அடையாளம் / LoR கடிதம்', 'వెండింగ్ ఐడీ / LoR లేఖ'],
    options: yesNo,
  },
  businessPlan: {
    section: 'scheme',
    labels: ['Business / machinery quotation', 'व्यवसाय / उपकरण कोटेशन', 'தொழில் / இயந்திர விலைப்பட்டியல்', 'వ్యాపార / యంత్ర కొటేషన్'],
    options: yesNo,
  },
}

const specific = {
  kisan: ['landRecord'],
  fasal: ['landRecord'],
  ujjwala: ['familyProof', 'addressProof'],
  awas: ['incomeCertificate', 'propertyProof', 'addressProof'],
  suryaghar: ['electricityBill', 'propertyProof'],
  ration: ['familyProof', 'addressProof', 'incomeCertificate'],
  ayushman: ['familyProof', 'incomeCertificate'],
  pension: ['ageOrDisabilityProof', 'incomeCertificate'],
  suraksha: ['ageOrDisabilityProof'],
  rural: ['jobCard'],
  eshram: ['registrationChannel'],
  vishwakarma: ['tradeSupport'],
  mudra: ['businessPlan', 'casteCertificate'],
  svanidhi: ['vendingCertificate'],
  jandhan: ['addressProof'],
  sukanya: ['birthCertificate', 'addressProof'],
  matru: ['birthCertificate'],
  scholarship: ['bonafideCertificate', 'incomeCertificate', 'casteCertificate'],
  voter: ['ageOrDisabilityProof', 'addressProof'],
  pan: ['ageOrDisabilityProof', 'addressProof'],
  certificates: ['addressProof', 'incomeCertificate', 'casteCertificate'],
}

export const personalDetailKeys = ['guardianName', 'dob', 'gender', 'mobile', 'email', 'category', 'maritalStatus', 'annualIncome']
export const addressDetailKeys = ['streetAddress', 'subdistrict', 'localAuthority', 'pin']
export const identityDetailKeys = ['aadhaarMasked', 'aadhaarName', 'aadhaarMobileLinked', 'pan', 'rationCard', 'voterId']
export const bankDetailKeys = ['bankAccount', 'ifsc', 'bankName']

export function schemeOptionalFields(service) {
  return service && specific[service] ? specific[service] : []
}

export function optionalFields(service) {
  if (!service) return []
  const ordered = [
    'pin',
    'localAuthority',
    ...schemeOptionalFields(service),
    ...personalDetailKeys,
    'streetAddress',
    'subdistrict',
    ...identityDetailKeys,
    ...bankDetailKeys,
  ]
  return [...new Set(ordered)]
}

export function normalizeDigits(text) {
  return text
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966))
    .replace(/[௦-௯]/g, digit => String(digit.charCodeAt(0) - 0xbe6))
    .replace(/[౦-౯]/g, digit => String(digit.charCodeAt(0) - 0xc66))
}

export function formatAadhaarDigits(digits) {
  const clean = normalizeDigits(digits).replace(/\D/g, '').slice(0, 12)
  return clean.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function maskAadhaarDigits(digits) {
  const clean = normalizeDigits(digits).replace(/\D/g, '')
  if (clean.length < 4) return '•••• •••• ••••'
  return '•••• •••• ' + clean.slice(-4)
}

export function extractAadhaarCandidate(text) {
  const normalized = normalizeDigits(text)
  const labeled = normalized.match(/(?:\baadhaa?r\b|आधार|ஆதார்|ఆధార్)(?:\s+(?:card|कार्ड|அட்டை|కార్డ్|కార్డు))?(?:\s+(?:number|no\.?|नंबर|संख्या|எண்|నంబర్|సంఖ్య))?(?:\s+(?:is|है))?\s*[:=]?\s*([0-9][0-9\s\-/.·]{10,24}[0-9])/iu)
  const raw = labeled?.[1] ?? normalized.match(/(?<!\d)(?:\d{12}|\d{4}[\s\-/.·]{1,4}\d{4}[\s\-/.·]{1,4}\d{4})(?!\d)/)?.[0]
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (digits.length !== 12) return null
  const check = checkAadhaar(digits)
  return { digits, ...check, lastFour: digits.slice(-4), masked: maskAadhaarDigits(digits) }
}

export function validateDetailValue(key, value) {
  const trimmed = (value ?? '').trim()
  if (!trimmed) return true
  if (key === 'pin') return /^[1-9][0-9]{5}$/.test(trimmed) || /^[0-9]{6}$/.test(trimmed)
  if (key === 'mobile') return /^[6-9][0-9]{9}$/.test(trimmed)
  if (key === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  if (key === 'pan') return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(trimmed.toUpperCase())
  if (key === 'ifsc') return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(trimmed.toUpperCase())
  if (key === 'bankAccount') return /^[0-9]{9,18}$/.test(trimmed.replace(/\s+/g, ''))
  return true
}

export function readOptionalDetails(text) {
  const pin = text.match(/(?:\b(?:postal\s+)?pin(?:\s*code)?\b|पिन(?:\s*कोड)?|அஞ்சல்\s*குறியீடு|பின்\s*கோட்(?:டு)?|பின்கோடு|పిన్\s*కోడ్)\s*(?:is\s+|है\s+|[:：=-]\s*)?([0-9०-९௦-௯౦-౯]{6})(?!\p{Nd})/iu)
  const authority = text.match(/(?:\bgram panchayat\b|\bmunicipality\b|ग्राम पंचायत|नगर निकाय|கிராம ஊராட்சி|நகராட்சி|గ్రామ పంచాయతీ|మున్సిపాలిటీ)\s*[:：]\s*([\p{L}\p{M}][\p{L}\p{M}'’ -]{0,69})(?=\s*[,.;!।\n]|$)/iu)
  return {
    ...(pin && { pin: normalizeDigits(pin[1]) }),
    ...(authority && { localAuthority: authority[1].trim() }),
  }
}

export function readPersonalAndIdentityDetails(safeText, localeIndex = 0) {
  const normalized = normalizeDigits(safeText)
  const out = {}

  const guardian = safeText.match(/(?:(?:father|mother|spouse|husband|guardian)(?:'s|’s)?\s+name|\b(?:s\/o|d\/o|w\/o|c\/o)\b|पिता\s*(?:का\s*नाम)?|पति\s*(?:का\s*नाम)?|माता\s*(?:का\s*नाम)?|अभिभावक\s*(?:का\s*नाम)?|தந்தை\s*பெயர்|துணைவர்\s*பெயர்|తండ్రి\s*పేరు|భర్త\s*పేరు)\s*(?:is|है|:|：)?\s*([\p{L}\p{M}][\p{L}\p{M}.'’ -]{1,65}?)(?=\s*(?:[,.;!।\n]|$|\b(?:dob|age|gender|mobile|phone|email|pan|ifsc|village|district|state|pin|category)\b))/iu)
  if (guardian?.[1]?.trim()) out.guardianName = guardian[1].trim()

  const dobMatch = normalized.match(/(?:\b(?:dob|date\s+of\s+birth|birth\s*date|born\s+on)\b|जन्म\s*तिथि|பிறந்த\s*தேதி|పుట్టిన\s*తేదీ)\s*(?:is|है|:|：)?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/iu)
  const ageStandalone = normalized.match(/(?:^|[.;।,\n]\s*)(?:my\s+age\s+is|age\s*(?:is|:)|मेरी\s+उम्र|उम्र\s*:|வயது\s*:|వయసు\s*:)\s*(\d{1,3})\b/iu)
  if (dobMatch?.[1]) out.dob = dobMatch[1].trim()
  else if (ageStandalone?.[1]) out.dob = ageStandalone[1].trim()

  const genderLabeled = safeText.match(/(?:\bgender\b|\bsex\b|लिंग|பாலினம்|లింగం)\s*(?:is|है|:|：)?\s*(female|male|other|transgender|महिला|पुरुष|अन्य|பெண்|ஆண்|மற்றவை|స్త్రీ|పురుషుడు|ఇతరులు)/iu)
  const genderToken = genderLabeled?.[1] ?? safeText.match(/(?:^|[.;।,\n]\s*)(female|male|transgender|महिला|पुरुष|பெண்|ஆண்|స్త్రీ|పురుషుడు)(?=$|[.;।,\n])/iu)?.[1]
  if (genderToken) {
    const low = genderToken.toLowerCase()
    if (/^(female|महिला|பெண்|స్త్రీ)$/u.test(low)) out.gender = details.gender.options[0][localeIndex]
    else if (/^(male|पुरुष|ஆண்|పురుషుడు)$/u.test(low)) out.gender = details.gender.options[1][localeIndex]
    else out.gender = details.gender.options[2][localeIndex]
  }

  const mobileLabeled = normalized.match(/(?:\b(?:mobile|phone|contact|whatsapp)(?:\s+(?:no|number))?\b|मोबाइल(?:\s*नंबर)?|फ़ोन(?:\s*नंबर)?|फोन(?:\s*नंबर)?|மொபைல்(?:\s*எண்)?|మొబైల్(?:\s*నంబర్)?)\s*(?:is|है|:|：)?\s*(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5}|\d{10})(?!\d)/iu)
  const mobileBare = normalized.match(/(?<!\d)(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})(?!\d)/)
  const mobileDigits = (mobileLabeled?.[1] ?? mobileBare?.[1])?.replace(/\D/g, '')
  if (mobileDigits && /^[6-9]\d{9}$/.test(mobileDigits)) out.mobile = mobileDigits

  const emailMatch = safeText.match(/\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/)
  if (emailMatch?.[1]) out.email = emailMatch[1].trim()

  const categoryMatch = safeText.match(/(?:\b(?:social\s+)?category\b|\bcaste\s+category\b|सामाजिक\s*वर्ग|वर्ग|பிரிவு|సామాజిక\s*వర్గం)\s*(?:is|है|:|：)?\s*(general|obc|sc|st|ews|सामान्य|ओबीसी|एससी|एसटी|ईडब्ल्यूएस)/iu)
  if (categoryMatch?.[1]) {
    const token = categoryMatch[1].toUpperCase()
    const map = { GENERAL: 0, 'सामान्य': 0, OBC: 1, 'ओबीसी': 1, SC: 2, 'एससी': 2, ST: 3, 'एसटी': 3, EWS: 4, 'ईडब्ल्यूएस': 4 }
    const idx = map[token]
    if (idx !== undefined) out.category = details.category.options[idx][localeIndex]
  }

  const incomeMatch = normalized.match(/(?:\bannual\s+(?:household\s+)?income\b|\bincome\b|वार्षिक\s*आय|आय|ஆண்டு\s*வருமானம்|వార్షిక\s*ఆదాయం)\s*(?:is|है|:|：)?\s*((?:₹|rs\.?|inr)?\s*[\d,.]+(?:\s*(?:lakh|lac|thousand|k|लाख|हज़ार|हजार))?)/iu)
  if (incomeMatch?.[1]?.trim()) out.annualIncome = incomeMatch[1].trim()

  const subdistMatch = safeText.match(/(?:\b(?:block|tehsil|taluk|taluka|mandal)\b|ब्लॉक|तहसील|तालुका|வட்டம்|தாலுகா|మండలం)\s*(?:is|है|:|：)?\s*([\p{L}\p{M}][\p{L}\p{M}'’ -]{1,60}?)(?=\s*[,.;!।\n]|$)/iu)
  if (subdistMatch?.[1]?.trim()) out.subdistrict = subdistMatch[1].trim()

  const streetMatch = safeText.match(/(?:\b(?:house|door|flat)\s*(?:no\.?|number|[:：])\b|\b(?:street|colony|ward)\s*(?:no\.?|number|is|[:：])|मकान\s*(?:नंबर|सं\.|[:：])|गली\s*[:：]|वार्ड\s*(?:नंबर|संख्या|[:：])|வீட்டு\s*எண்|தெரு\s*[:：]|ఇంటి\s*నంబర్|వీధి\s*[:：])\s*([^.;!।\n]{1,80}?)(?=\s*(?:[,.;!।\n]|$|\b(?:village|town|district|state|pin)\b))/iu)
  if (streetMatch?.[1]?.trim()) out.streetAddress = streetMatch[1].trim()

  const panMatch = normalized.match(/(?:\bpan(?:\s+(?:card|no\.?|number))?\b|पैन(?:\s*नंबर)?|பான்|పాన్)\s*(?:is|है|:|：)?\s*([A-Z]{5}\d{4}[A-Z])\b/iu)
    ?? normalized.match(/\b([A-Z]{5}\d{4}[A-Z])\b/)
  if (panMatch?.[1]) out.pan = panMatch[1].toUpperCase()

  const ifscMatch = normalized.match(/(?:\bifsc(?:\s+code)?\b|आईएफएससी)\s*(?:is|है|:|：)?\s*([A-Z]{4}0[A-Z0-9]{6})\b/iu)
    ?? normalized.match(/\b([A-Z]{4}0[A-Z0-9]{6})\b/)
  if (ifscMatch?.[1]) out.ifsc = ifscMatch[1].toUpperCase()

  const acctMatch = normalized.match(/(?:\b(?:bank\s+)?account(?:\s+(?:no\.?|number))?\b|खाता\s*(?:संख्या|नंबर)|வங்கிக்\s*கணக்கு|బ్యాంక్\s*ఖాతా)\s*(?:is|है|:|：)?\s*(\d{9,18})(?!\d)/iu)
  if (acctMatch?.[1]) out.bankAccount = acctMatch[1]

  const rationMatch = normalized.match(/(?:\bration\s+card(?:\s+(?:no\.?|number|type))?\b|राशन\s*कार्ड(?:\s*(?:नंबर|संख्या))?|ரேஷன்\s*கார்டு|రేషన్\s*కార్డు)\s*(?:is|है|:|：)?\s*([A-Za-z0-9\/-]{3,28})(?=\s*[,.;!।\n]|$)/iu)
  if (rationMatch?.[1] && !/^(?:available|yes|no|new|apply|required)$/i.test(rationMatch[1])) {
    out.rationCard = rationMatch[1].trim()
  }

  const voterMatch = normalized.match(/(?:\b(?:voter\s*id|epic)(?:\s+(?:no\.?|number))?\b|वोटर\s*आईडी|வாக்காளர்\s*எண்|ఓటర్\s*ఐడి)\s*(?:is|है|:|：)?\s*([A-Z]{2,3}\d{6,8})\b/iu)
  if (voterMatch?.[1]) out.voterId = voterMatch[1].toUpperCase()

  return out
}
