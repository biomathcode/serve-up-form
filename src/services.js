export const services = {
  kisan: {
    match: /pm[ -]?kisan|farmer income support|farm income support|किसान सम्मान|किसान सहायता/iu,
    title: ['PM-KISAN farmer support', 'पीएम-किसान सहायता'],
    summary: ['Register for farmer income support', 'किसान आय सहायता के लिए पंजीकरण'],
    objective: ['Register for PM-KISAN farmer support', 'पीएम-किसान सहायता के लिए पंजीकरण'],
    details: ['Tell me your name, village, district and state, and whether your family owns cultivable land.', 'अपना नाम, गाँव, ज़िला और राज्य बताइए। क्या आपके परिवार के नाम खेती की ज़मीन है?'],
    requirements: [
      ['Check the scheme’s exclusions and keep your cultivable land record available.', 'योजना के अपवर्जन देखें और कृषि भूमि का रिकॉर्ड तैयार रखें।'],
      ['Keep your Aadhaar, mobile and bank details ready for the official portal. The portal verifies Aadhaar before registration.', 'आधिकारिक पोर्टल के लिए आधार, मोबाइल और बैंक की जानकारी तैयार रखें। पंजीकरण से पहले पोर्टल आधार सत्यापित करता है।'],
    ],
    example: [
      'I want to register for PM-KISAN farmer support. My name is Meera Devi. My village is Rampur. District: Sehore. State: Madhya Pradesh. My family owns cultivable land and I have the land record. I can provide my documents on the official portal.',
      'मुझे पीएम-किसान सहायता के लिए पंजीकरण करना है। मेरा नाम मीरा देवी है। मेरा गाँव रामपुर है। ज़िला: सीहोर। राज्य: मध्य प्रदेश। मेरे परिवार के नाम खेती की ज़मीन है और मेरे पास उसका रिकॉर्ड है।',
    ],
    source: 'https://www.pmkisan.gov.in/RegistrationFormupdated.aspx',
    sourceLabel: ['Open official registration', 'आधिकारिक पंजीकरण खोलें'],
    officialIdentity: true,
    field: 'land',
  },
  ujjwala: {
    match: /ujjwala|cooking gas|lpg|उज्ज्वला|रसोई गैस/iu,
    title: ['Ujjwala cooking gas', 'उज्ज्वला रसोई गैस'],
    summary: ['Prepare a new LPG connection application', 'नए एलपीजी कनेक्शन का आवेदन तैयार करें'],
    objective: ['Apply for an Ujjwala LPG connection', 'उज्ज्वला गैस कनेक्शन के लिए आवेदन'],
    details: ['Tell me your name, village or town, district and state, and whether your household already has an LPG connection.', 'अपना नाम, गाँव या शहर, ज़िला और राज्य बताइए। क्या आपके घर में पहले से एलपीजी कनेक्शन है?'],
    requirements: [
      ['Check the adult-woman, household deprivation and existing LPG connection criteria.', 'वयस्क महिला, परिवार की वंचना और मौजूदा एलपीजी कनेक्शन से जुड़े मानदंड देखें।'],
      ['Prepare KYC, applicable address proof, family composition proof, Aadhaar copies, bank proof and the deprivation declaration. Migrants can use the prescribed self-declaration where applicable.', 'केवाईसी, लागू पता प्रमाण, परिवार का प्रमाण, आधार की प्रतियाँ, बैंक प्रमाण और वंचना घोषणा तैयार रखें। प्रवासी आवेदक जहाँ लागू हो निर्धारित स्व-घोषणा दे सकते हैं।'],
      ['Apply through the official portal or an LPG distributor.', 'आधिकारिक पोर्टल या एलपीजी वितरक के माध्यम से आवेदन करें।'],
    ],
    example: [
      'I want to apply for Ujjwala cooking gas. My name is Saira Begum. My village is Rampur. District: Barabanki. State: Uttar Pradesh. My household does not have an LPG connection. I have a ration card and can bring it to the distributor.',
      'मुझे उज्ज्वला रसोई गैस कनेक्शन चाहिए। मेरा नाम सायरा बेगम है। मेरा गाँव रामपुर है। ज़िला: बाराबंकी। राज्य: उत्तर प्रदेश। मेरे घर में एलपीजी कनेक्शन नहीं है और मेरे पास राशन कार्ड है।',
    ],
    source: 'https://www.pmuy.gov.in/ujjwala2.html',
    sourceLabel: ['Open official application guidance', 'आधिकारिक आवेदन निर्देश खोलें'],
    officialIdentity: true,
    field: 'connection',
  },
  rural: {
    match: /rural work|employment registration for my household|काम का पंजीकरण|job card|gramin rozgar|mgnrega|nrega|vb[ -]?g ram g|मनरेगा|रोज़गार कार्ड|रोजगार कार्ड|ग्रामीण रोज़गार|जॉब कार्ड/iu,
    title: ['Rural work registration', 'ग्रामीण रोज़गार पंजीकरण'],
    summary: ['Prepare a rural employment card request', 'ग्रामीण रोज़गार कार्ड का आवेदन तैयार करें'],
    objective: ['Apply for a Gramin Rozgar Guarantee Card', 'ग्रामीण रोज़गार गारंटी कार्ड के लिए आवेदन'],
    details: ['Tell me your name, village, district and state, and which adults in your household want work.', 'अपना नाम, गाँव, ज़िला और राज्य बताइए। परिवार के किन वयस्क सदस्यों को काम चाहिए?'],
    requirements: [
      ['Prepare the names, ages and address details for household registration at your Gram Panchayat.', 'ग्राम पंचायत में पंजीकरण के लिए घर के सदस्यों के नाम, उम्र और पते की जानकारी तैयार रखें।'],
      ['If you already have an MGNREGA job card with completed e-KYC, ask the Gram Panchayat about the transition before applying for a new card.', 'अगर आपके पास ई-केवाईसी पूरा किया हुआ मनरेगा जॉब कार्ड है, तो नए कार्ड के लिए आवेदन करने से पहले ग्राम पंचायत से पूछें।'],
    ],
    example: [
      'I want to register my household for rural work. My name is Rekha Devi. My village is Devpur. District: Gaya. State: Bihar. Household adults seeking work: Rekha Devi, age 34, and Arun Kumar, age 37. We do not have an existing job card.',
      'मैं अपने परिवार का ग्रामीण रोज़गार के लिए पंजीकरण कराना चाहती हूँ। मेरा नाम रेखा देवी है। मेरा गाँव देवपुर है। ज़िला: गया। राज्य: बिहार। काम चाहने वाले वयस्क: रेखा देवी, उम्र 34, और अरुण कुमार, उम्र 37। हमारे पास जॉब कार्ड नहीं है।',
    ],
    source: 'https://www.pib.gov.in/FaqDetails.aspx?ModuleId=4&NoteId=158511&id=158511&lang=2&reg=48',
    sourceLabel: ['Read official registration guidance', 'आधिकारिक पंजीकरण निर्देश पढ़ें'],
    field: 'household',
  },
  eshram: {
    match: /e[ -]?shram|unorgani[sz]ed worker registration|असंगठित कामगार.{0,24}पंजीकरण|ई[ -]?श्रम/iu,
    title: ['eShram worker registration', 'ई-श्रम पंजीकरण'],
    summary: ['Register as an unorganised worker', 'असंगठित कामगार के रूप में पंजीकरण'],
    objective: ['Register as a worker on eShram', 'ई-श्रम पर कामगार के रूप में पंजीकरण'],
    details: ['Tell me your name, village or town, district, state and the kind of work you do.', 'अपना नाम, गाँव या शहर, ज़िला, राज्य और अपने काम के बारे में बताइए।'],
    requirements: [
      ['Check the current unorganised-worker registration criteria on the official portal.', 'असंगठित कामगार के पंजीकरण की मौजूदा शर्तें आधिकारिक पोर्टल पर देखें।'],
      ['For self-registration, keep your Aadhaar and Aadhaar-linked mobile ready. If your mobile is unlinked, a Common Service Centre or State Seva Kendra can assist with biometric registration.', 'स्व-पंजीकरण के लिए आधार और उससे जुड़ा मोबाइल तैयार रखें। मोबाइल जुड़ा न हो तो सीएससी या राज्य सेवा केंद्र में बायोमेट्रिक पंजीकरण करा सकते हैं।'],
    ],
    example: [
      'I want to register on eShram. My name is Kiran Devi. My town is Sitapur. District: Sitapur. State: Uttar Pradesh. I work as a domestic worker in several households. I can use my Aadhaar-linked phone on the official portal.',
      'मैं ई-श्रम पर पंजीकरण करना चाहती हूँ। मेरा नाम किरण देवी है। मेरा शहर सीतापुर है। ज़िला: सीतापुर। राज्य: उत्तर प्रदेश। काम: कई घरों में घरेलू काम। मेरा मोबाइल आधार से जुड़ा है।',
    ],
    source: 'https://eshram.gov.in/faqs',
    sourceLabel: ['Open official eShram registration guidance', 'आधिकारिक ई-श्रम पंजीकरण निर्देश खोलें'],
    officialIdentity: true,
    field: 'occupation',
  },
  vishwakarma: {
    match: /pm[ -]?vishwakarma|vishwakarma (?:scheme|registration)|artisan registration|कारीगर योजना.{0,12}पंजीकरण|पीएम[ -]?विश्वकर्मा|विश्वकर्मा योजना|^\s*(?:vishwakarma|विश्वकर्मा)\s*$/iu,
    title: ['PM Vishwakarma artisan support', 'पीएम विश्वकर्मा कारीगर सहायता'],
    summary: ['Apply for traditional artisan support', 'पारंपरिक कारीगर सहायता के लिए आवेदन'],
    objective: ['Apply for PM Vishwakarma artisan support', 'पीएम विश्वकर्मा कारीगर सहायता के लिए आवेदन'],
    details: ['Tell me your name, village or town, district, state and the traditional trade you practise.', 'अपना नाम, गाँव या शहर, ज़िला, राज्य और अपना पारंपरिक काम बताइए।'],
    requirements: [
      ['Check whether your trade is among the 18 covered trades and review the scheme’s age and other eligibility criteria.', 'देखें कि आपका काम योजना के 18 व्यवसायों में शामिल है और उम्र व अन्य पात्रता शर्तें जाँचें।'],
      ['Apply at a Common Service Centre. Bring your Aadhaar for biometric authentication and have your bank account details ready for the application.', 'कॉमन सर्विस सेंटर में आवेदन करें। बायोमेट्रिक सत्यापन के लिए आधार और आवेदन के लिए बैंक की जानकारी तैयार रखें।'],
    ],
    example: [
      'I want to apply for PM Vishwakarma. My name is Mohan Lal. My town is Kekri. District: Ajmer. State: Rajasthan. My trade is carpentry and I make wooden doors and furniture by hand. I can visit a Common Service Centre to apply.',
      'मैं पीएम विश्वकर्मा के लिए आवेदन करना चाहता हूँ। मेरा नाम मोहन लाल है। मेरा शहर केकड़ी है। ज़िला: अजमेर। राज्य: राजस्थान। काम: बढ़ईगीरी। मैं हाथ से लकड़ी के दरवाज़े और फर्नीचर बनाता हूँ। मैं कॉमन सर्विस सेंटर जा सकता हूँ।',
    ],
    source: 'https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=159998&lang=2&reg=48',
    sourceLabel: ['Read the official PM Vishwakarma application process', 'आधिकारिक पीएम विश्वकर्मा आवेदन प्रक्रिया पढ़ें'],
    officialIdentity: true,
    field: 'occupation',
  },
}

export function findService(text) {
  const matches = Object.keys(services).filter(key => services[key].match.test(text))
  return matches.length === 1 ? matches[0] : null
}
