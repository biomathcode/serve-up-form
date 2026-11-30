import {
  details,
  normalizeDigits,
  readOptionalDetails,
  readPersonalAndIdentityDetails,
  validateDetailValue,
} from './application-details.js'
import { findService, services } from './services.js'
import { findAddressInNarrative, findLocationPair, isLocationQuestion, readLocationReply, readShortPlace } from './locations.js'

export const fields = {
  name: [
    'Name', 'नाम', 'பெயர்', 'పేరు',
    'Could you tell me your name?', 'क्या आप अपना नाम बता सकते हैं?', 'உங்கள் பெயரைச் சொல்ல முடியுமா?', 'మీ పేరు చెప్పగలరా?',
  ],
  district: [
    'District', 'ज़िला', 'மாவட்டம்', 'జిల్లా',
    'Which district do you live in?', 'आप किस ज़िले में रहते हैं?', 'நீங்கள் எந்த மாவட்டத்தில் வசிக்கிறீர்கள்?', 'మీరు ఏ జిల్లాలో నివసిస్తున్నారు?',
  ],
  village: [
    'Village or town', 'गाँव या शहर', 'கிராமம் அல்லது நகரம்', 'గ్రామం లేదా పట్టణం',
    'Which village or town do you live in?', 'आप किस गाँव या शहर में रहते हैं?', 'நீங்கள் எந்த கிராமம் அல்லது நகரத்தில் வசிக்கிறீர்கள்?', 'మీరు ఏ గ్రామం లేదా పట్టణంలో నివసిస్తున్నారు?',
  ],
  state: [
    'State or UT', 'राज्य या केंद्र शासित प्रदेश', 'மாநிலம் அல்லது யூனியன் பிரதேசம்', 'రాష్ట్రం లేదా కేంద్రపాలిత ప్రాంతం',
    'Which state or union territory do you live in?', 'आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं?', 'நீங்கள் எந்த மாநிலம் அல்லது யூனியன் பிரதேசத்தில் வசிக்கிறீர்கள்?', 'మీరు ఏ రాష్ట్రం లేదా కేంద్రపాలిత ప్రాంతంలో నివసిస్తున్నారు?',
  ],
  land: [
    'Cultivable land ownership', 'खेती की ज़मीन का स्वामित्व', 'விவசாய நில உரிமை', 'వ్యవసాయ భూమి యాజమాన్యం',
    'Does your family own cultivable land?', 'क्या आपके परिवार के नाम खेती की ज़मीन है?', 'உங்கள் குடும்பத்திற்கு விவசாய நிலம் உள்ளதா?', 'మీ కుటుంబానికి వ్యవసాయ భూమి ఉందా?',
  ],
  connection: [
    'Existing household LPG connection', 'घर का मौजूदा एलपीजी कनेक्शन', 'தற்போதுள்ள வீட்டு எல்பிஜி இணைப்பு', 'ప్రస్తుత ఇంటి ఎల్పీజీ కనెక్షన్',
    'Does your household already have an LPG connection?', 'क्या आपके घर में पहले से एलपीजी कनेक्शन है?', 'உங்கள் வீட்டில் ஏற்கனவே எல்பிஜி இணைப்பு உள்ளதா?', 'మీ ఇంట్లో ఇప్పటికే ఎల్పీజీ కనెక్షన్ ఉందా?',
  ],
  household: [
    'Adults seeking work and their ages', 'काम चाहने वाले वयस्क और उनकी उम्र', 'வேலை தேடும் பெரியவர்கள் மற்றும் வயது', 'పని కోరే వయోజనులు మరియు వారి వయసు',
    'Which adults in your household want work, and how old are they?', 'आपके परिवार में किन वयस्कों को काम चाहिए और उनकी उम्र क्या है?', 'உங்கள் குடும்பத்தில் எந்த பெரியவர்களுக்கு வேலை வேண்டும், அவர்களின் வயது என்ன?', 'మీ ఇంట్లో ఏ వయోజనులకు పని కావాలి, వారి వయసు ఎంత?',
  ],
  occupation: [
    'Work or trade', 'काम या व्यवसाय', 'வேலை அல்லது தொழில்', 'పని లేదా వృత్తి',
    'What kind of work do you do?', 'आप किस तरह का काम करते हैं?', 'நீங்கள் என்ன வகையான வேலை செய்கிறீர்கள்?', 'మీరు ఎలాంటి పని చేస్తారు?',
  ],
  cropDetails: [
    'Season, crop & insured area', 'फसल, मौसम व रकबा', 'பருவம், பயிர் & பரப்பளவு', 'సీజన్, పంట & విస్తీర్ణం',
    'Which season and crop do you want to insure, and on how much land?', 'किस मौसम और फसल का बीमा कराना है और कितनी ज़मीन पर?', 'எந்தப் பருவம் மற்றும் பயிருக்கு எவ்வளவு நிலத்தில் காப்பீடு செய்ய வேண்டும்?', 'ఏ సీజన్ మరియు పంటకు ఎంత భూమిలో బీమా చేయాలి?',
  ],
  housingStatus: [
    'Current housing status', 'आवास की वर्तमान स्थिति', 'தற்போதைய வீட்டு நிலை', 'ప్రస్తుత ఇంటి పరిస్థితి',
    'What is your current housing condition (e.g. kutcha house, rented, no pucca house)?', 'आपके मौजूदा घर की स्थिति क्या है (जैसे कच्चा मकान, किराए का या पक्का घर नहीं)?', 'உங்கள் தற்போதைய வீட்டு நிலை என்ன (குடிசை, வாடகை அல்லது கான்கிரீட் வீடு இல்லை)?', 'మీ ప్రస్తుత ఇంటి స్థితి ఏమిటి (కచ్చా ఇల్లు, అద్దె ఇల్లు లేదా పక్కా ఇల్లు లేదు)?',
  ],
  electricityDetails: [
    'Roof ownership & solar capacity / meter', 'छत स्वामित्व व बिजली कनेक्शन', 'கூரை உரிமை & மின் இணைப்பு விவரம்', 'పైకప్పు యాజమాన్యం & విద్యుత్ వివరాలు',
    'Do you own the roof, and what solar capacity or consumer number is needed?', 'क्या छत आपके नाम है, और कितने किलोवाट सोलर या किस कंज्यूमर नंबर के लिए आवेदन है?', 'வீட்டுக் கூரை சொந்தமானதா, எத்தனை கிலோவாட் சூரிய மின்சக்தி தேவை?', 'ఇంటి పైకప్పు సొంతమా, ఎన్ని కిలోవాట్ల సోలార్ లేదా కన్స్యూమర్ నంబర్ వివరాలు చెప్పండి?',
  ],
  rationAction: [
    'Ration card request', 'राशन कार्ड अनुरोध', 'ரேஷன் கார்டு கோரிக்கை', 'రేషన్ కార్డు అభ్యర్థన',
    'What ration card service do you need (new card, add member, transfer, or e-KYC)?', 'आपको राशन कार्ड की कौन-सी सेवा चाहिए (नया कार्ड, सदस्य जोड़ना, ट्रांसफर या ई-केवाईसी)?', 'ரேஷன் கார்டில் எந்த சேவை வேண்டும் (புதிய அட்டை, உறுப்பினர் சேர்க்கை, மாற்றம் அல்லது e-KYC)?', 'రేషన్ కార్డులో మీకు ఏ సేవ కావాలి (కొత్త కార్డు, సభ్యుల చేర్పు, బదిలీ లేదా e-KYC)?',
  ],
  healthBasis: [
    'Ayushman eligibility basis', 'आयुष्मान पात्रता आधार', 'ஆயுஷ்மான் தகுதி அடிப்படை', 'ఆయుష్మాన్ అర్హత ఆధారం',
    'What is your eligibility basis (ration card, SECC list, or age 70+ senior citizen)?', 'आपकी पात्रता का आधार क्या है (राशन कार्ड, SECC सूची या 70+ वरिष्ठ नागरिक)?', 'உங்கள் தகுதி அடிப்படை என்ன (ரேஷன் கார்டு, SECC பட்டியல் அல்லது 70+ மூத்த குடிமக்கள்)?', 'మీ అర్హత ఆధారం ఏమిటి (రేషన్ కార్డు, SECC జాబితా లేదా 70+ సీనియర్ సిటిజన్)?',
  ],
  pensionType: [
    'Pension category', 'पेंशन श्रेणी', 'ஓய்வூதிய வகை', 'పెన్షన్ వర్గం',
    'Which pension do you want to apply for (Old Age 60+, Widow, or Disability)?', 'आप किस पेंशन के लिए आवेदन कर रहे हैं (वृद्धावस्था 60+, विधवा या दिव्यांग)?', 'எந்த ஓய்வூதியத்திற்கு விண்ணப்பிக்கிறீர்கள் (முதியோர் 60+, விதவை அல்லது மாற்றுத்திறனாளி)?', 'మీరు ఏ పెన్షన్ కోసం దరఖాస్తు చేస్తున్నారు (వృద్ధాప్య 60+, వితంతు లేదా దివ్యాంగ)?',
  ],
  insurancePlan: [
    'Insurance cover selection', 'बीमा योजना विकल्प', 'காப்பீட்டுத் திட்டம்', 'బీమా పథకం ఎంపిక',
    'Which cover do you want: PMSBY (₹20 accident), PMJJBY (₹436 life), or Both?', 'आपको कौन-सा बीमा चाहिए: PMSBY (₹20 दुर्घटना), PMJJBY (₹436 जीवन), या दोनों?', 'எந்தக் காப்பீடு வேண்டும்: PMSBY (₹20 விபத்து), PMJJBY (₹436 ஆயுள்) அல்லது இரண்டும்?', 'మీకు ఏ బీమా కావాలి: PMSBY (₹20 ప్రమాద), PMJJBY (₹436 జీవిత) లేదా రెండూ?',
  ],
  loanDetails: [
    'Business activity & loan amount', 'व्यवसाय और आवश्यक ऋण', 'தொழில் & தேவையான கடன்', 'వ్యాపారం & కావలసిన రుణం',
    'What business is the loan for, and roughly how much amount (Shishu / Kishor / Tarun)?', 'यह लोन किस व्यवसाय के लिए है और कितनी राशि चाहिए (शिशु / किशोर / तरुण)?', 'இந்தக் கடன் எந்தத் தொழிலுக்காக, எவ்வளவு தொகை தேவை (சிசு / கிஷோர் / தருண்)?', 'ఈ రుణం ఏ వ్యాపారం కోసం మరియు ఎంత మొత్తం కావాలి (శిశు / కిషోర్ / తరుణ్)?',
  ],
  vendingDetails: [
    'Vending item & LoR / ID status', 'विक्रय वस्तु व वेंडिंग आईडी स्थिति', 'விற்பனை பொருள் & அடையாள நிலை', 'అమ్మే వస్తువు & వెండింగ్ ఐడీ స్థితి',
    'What do you sell on the street, and do you have a Vending ID or LoR letter?', 'आप क्या सामान बेचते हैं, और क्या आपके पास वेंडिंग आईडी या अनुशंसा पत्र (LoR) है?', 'நீங்கள் என்ன விற்பனை செய்கிறீர்கள், வியாபார அடையாள அட்டை அல்லது LoR உள்ளதா?', 'మీరు ఏమి అమ్ముతారు మరియు మీ దగ్గర వెండింగ్ ఐడీ లేదా LoR ఉందా?',
  ],
  bankAction: [
    'Bank account request', 'बैंक खाता अनुरोध', 'வங்கிக் கணக்கு கோரிக்கை', 'బ్యాంక్ ఖాతా అభ్యర్థన',
    'Do you need a new Jan Dhan zero-balance account, RuPay card, or Aadhaar seeding?', 'क्या आपको नया जन धन खाता, रुपे कार्ड या आधार डीबीटी सीडिंग करानी है?', 'புதிய ஜன் தன் கணக்கு, ரூபே அட்டை அல்லது ஆதார் இணைப்பு எது தேவை?', 'కొత్త జన్ ధన్ ఖాతా, రూపే కార్డు లేదా ఆధార్ సీడింగ్ ఏది కావాలి?',
  ],
  girlChildDetails: [
    'Girl child name & age', 'बालिका का नाम व उम्र', 'பெண் குழந்தையின் பெயர் & வயது', 'ఆడపిల్ల పేరు & వయసు',
    'What is the girl child’s name and age (must be under 10 years)?', 'बेटी का नाम और उम्र क्या है (10 वर्ष से कम)?', 'பெண் குழந்தையின் பெயர் மற்றும் வயது என்ன (10 வயதுக்குட்பட்டவர்)?', 'ఆడపిల్ల పేరు మరియు వయసు ఎంత (10 ఏళ్ల లోపు)?',
  ],
  maternityStage: [
    'Child order & MCP registration', 'शिशु क्रम व MCP पंजीकरण', 'குழந்தை வரிசை & MCP பதிவு', 'బిడ్డ క్రమం & MCP నమోదు',
    'Is this for the first child or second girl child, and is the MCP card registered?', 'क्या यह पहला शिशु है या दूसरी बेटी, और क्या आंगनवाड़ी में MCP कार्ड पंजीकृत है?', 'இது முதல் குழந்தையா அல்லது இரண்டாவது பெண் குழந்தையா, MCP அட்டை பதிவு உள்ளதா?', 'ఇది మొదటి బిడ్డా లేదా రెండవ ఆడపిల్లా, మరియు MCP కార్డు నమోదైందా?',
  ],
  educationDetails: [
    'Course, class & institution', 'कक्षा / कोर्स व संस्थान', 'படிப்பு & கல்வி நிறுவனம்', 'కోర్సు / తరగతి & సంస్థ',
    'Which class or course are you studying in, and which scholarship category?', 'आप किस कक्षा या कोर्स में पढ़ रहे हैं और किस छात्रवृत्ति के लिए आवेदन है?', 'நீங்கள் எந்த வகுப்பு அல்லது படிப்பில் படிக்கிறீர்கள்?', 'మీరు ఏ తరగతి లేదా కోర్సు చదువుతున్నారు?',
  ],
  voterAction: [
    'Voter ID request', 'वोटर आईडी अनुरोध', 'வாக்காளர் அட்டை கோரிக்கை', 'ఓటర్ ఐడి అభ్యర్థన',
    'Do you need a new Voter ID (Form 6), correction (Form 8), or address shift?', 'क्या आपको नया वोटर आईडी (फ़ॉर्म 6), सुधार (फ़ॉर्म 8) या पता बदलाव कराना है?', 'புதிய வாக்காளர் அட்டை (படிவம் 6), திருத்தம் (படிவம் 8) அல்லது முகவரி மாற்றமா?', 'కొత్త ఓటర్ ఐడి (ఫారం 6), సవరణ (ఫారం 8) లేదా చిరునామా మార్పు ఏది కావాలి?',
  ],
  panAction: [
    'PAN card request', 'पैन कार्ड अनुरोध', 'பான் கார்டு கோரிக்கை', 'పాన్ కార్డు అభ్యర్థన',
    'Do you want a new PAN card, correction/reprint, or Aadhaar–PAN linking?', 'क्या आपको नया पैन कार्ड बनवाना है, सुधार कराना है या आधार-पैन लिंक कराना है?', 'புதிய பான் கார்டு, திருத்தம் அல்லது ஆதார்-பான் இணைப்பு எது தேவை?', 'కొత్త పాన్ కార్డు, సవరణ లేదా ఆధార్-పాన్ లింకింగ్ ఏది కావాలి?',
  ],
  certificateType: [
    'Certificate requested', 'वांछित प्रमाण पत्र', 'தேவையான சான்றிதழ்', 'కావలసిన ధృవీకరణ పత్రం',
    'Which certificate do you need (Income, Caste, Residence/Domicile, or Birth/Death)?', 'आपको कौन-सा प्रमाण पत्र चाहिए (आय, जाति, निवास या जन्म/मृत्यु)?', 'எந்தச் சான்றிதழ் வேண்டும் (வருமானம், சாதி, இருப்பிடம் அல்லது பிறப்பு/இறப்பு)?', 'మీకు ఏ ధృవీకరణ పత్రం కావాలి (ఆదాయ, కుల, నివాస లేదా జనన/మరణ)?',
  ],
  need: [
    'Assistance requested', 'आवश्यक सहायता', 'கோரப்பட்ட உதவி', 'కోరిన సహాయం',
    'Choose the form you want to fill out.', 'जो फ़ॉर्म भरना है, उसे चुनें।', 'நீங்கள் நிரப்ப விரும்பும் படிவத்தைத் தேர்ந்தெடுக்கவும்.', 'మీరు నింపాలనుకునే ఫారాన్ని ఎంచుకోండి.',
  ],
  // Personal & Aadhaar guided follow-up questions
  guardianName: [
    'Father / Mother / Spouse name', 'पिता / माता / जीवनसाथी का नाम', 'தந்தை / தாய் / துணைவர் பெயர்', 'తండ్రి / తల్లి / జీవిత భాగస్వామి పేరు',
    'What is your father’s, mother’s, or spouse’s full name?', 'आपके पिता, माता या जीवनसाथी का पूरा नाम क्या है?', 'உங்கள் தந்தை, தாய் அல்லது துணைவரின் முழுப் பெயர் என்ன?', 'మీ తండ్రి, తల్లి లేదా జీవిత భాగస్వామి పూర్తి పేరు ఏమిటి?',
  ],
  dob: [
    'Date of birth or age', 'जन्म तिथि या उम्र', 'பிறந்த தேதி அல்லது வயது', 'పుట్టిన తేదీ లేదా వయసు',
    'What is your date of birth (DD/MM/YYYY) or current age?', 'आपकी जन्म तिथि (DD/MM/YYYY) या वर्तमान उम्र क्या है?', 'உங்கள் பிறந்த தேதி (DD/MM/YYYY) அல்லது வயது என்ன?', 'మీ పుట్టిన తేదీ (DD/MM/YYYY) లేదా వయసు ఎంత?',
  ],
  gender: [
    'Gender', 'लिंग', 'பாலினம்', 'లింగం',
    'What is the applicant’s gender?', 'आवेदक का लिंग क्या है?', 'விண்ணப்பதாரரின் பாலினம் என்ன?', 'దరఖాస్తుదారుని లింగం ఏమిటి?',
  ],
  mobile: [
    'Mobile number', 'मोबाइल नंबर', 'மொபைல் எண்', 'మొబైల్ నంబర్',
    'What is your 10-digit mobile number for updates and OTPs?', 'संदेश और ओटीपी के लिए आपका 10 अंकों का मोबाइल नंबर क्या है?', 'தகவல் மற்றும் OTP-க்கு உங்கள் 10 இலக்க மொபைல் எண் என்ன?', 'అప్‌డేట్స్ మరియు OTP ల కోసం మీ 10 అంకెల మొబైల్ నంబర్ ఎంత?',
  ],
  category: [
    'Social category', 'सामाजिक वर्ग', 'சமூகப் பிரிவு', 'సామాజిక వర్గం',
    'Which social category applies (General, OBC, SC, ST, or EWS)?', 'कौन-सा सामाजिक वर्ग लागू होता है (सामान्य, OBC, SC, ST या EWS)?', 'எந்த சமூகப் பிரிவு பொருந்தும் (General, OBC, SC, ST அல்லது EWS)?', 'ఏ సామాజిక వర్గం వర్తిస్తుంది (General, OBC, SC, ST లేదా EWS)?',
  ],
  aadhaarMobileLinked: [
    'Aadhaar-linked mobile', 'आधार से जुड़ा मोबाइल', 'ஆதாருடன் இணைக்கப்பட்ட மொபைல்', 'ఆధార్‌తో లింక్ చేసిన మొబైల్',
    'Is your mobile number linked to your Aadhaar card for OTP verification?', 'क्या आपका मोबाइल नंबर ओटीपी सत्यापन के लिए आधार से जुड़ा है?', 'OTP சரிபார்ப்பிற்கு உங்கள் மொபைல் எண் ஆதாருடன் இணைக்கப்பட்டுள்ளதா?', 'OTP ధృవీకరణ కోసం మీ మొబైల్ నంబర్ ఆధార్‌తో లింక్ అయి ఉందా?',
  ],
}

export const fieldQuickChoices = {
  land: [
    ['My family owns cultivable land', 'मेरे परिवार के नाम खेती की ज़मीन है', 'எங்கள் குடும்பத்திற்கு விவசாய நிலம் உள்ளது', 'మా కుటుంబానికి వ్యవసాయ భూమి ఉంది'],
    ['My family does not own cultivable land', 'मेरे परिवार के नाम खेती की ज़मीन नहीं है', 'எங்கள் குடும்பத்திற்கு விவசாய நிலம் இல்லை', 'మా కుటుంబానికి వ్యవసాయ భూమి లేదు'],
  ],
  connection: [
    ['My household does not have an LPG connection', 'मेरे घर में एलपीजी कनेक्शन नहीं है', 'எங்கள் வீட்டில் எல்பிஜி இணைப்பு இல்லை', 'మా ఇంట్లో ఎల్పీజీ కనెక్షన్ లేదు'],
    ['My household has an LPG connection', 'मेरे घर में एलपीजी कनेक्शन है', 'எங்கள் வீட்டில் எல்பிஜி இணைப்பு உள்ளது', 'మా ఇంట్లో ఎల్పీజీ కనెక్షన్ ఉంది'],
  ],
  housingStatus: [
    ['Living in a kutcha house with no pucca house', 'कच्चा मकान, पक्का घर नहीं है', 'குடிசை வீடு, கான்கிரீட் வீடு இல்லை', 'కచ్చా ఇల్లు, పక్కా ఇల్లు లేదు'],
    ['Living in rented or homeless condition', 'किराए के घर में या आवासहीन', 'வாடகை வீடு அல்லது வீடற்ற நிலை', 'అద్దె ఇల్లు లేదా ఇల్లు లేని స్థితి'],
    ['Semi-pucca house needing upgrade', 'अर्ध-पक्का मकान', 'பகுதி கான்கிரீட் வீடு', 'సెమీ పక్కా ఇల్లు'],
  ],
  rationAction: [
    ['New household ration card', 'नया परिवार राशन कार्ड', 'புதிய குடும்ப அட்டை', 'కొత్త కుటుంబ రేషన్ కార్డు'],
    ['Add family member', 'नए सदस्य का नाम जोड़ना', 'குடும்ப உறுப்பினர் சேர்க்கை', 'కుటుంబ సభ్యుడిని చేర్చుట'],
    ['Address transfer / ONORC', 'पता स्थानांतरण / ONORC', 'முகவரி மாற்றம் / ONORC', 'చిరునామా బదిలీ / ONORC'],
    ['Aadhaar e-KYC update', 'आधार ई-केवाईसी अपडेट', 'ஆதார் e-KYC புதுப்பிப்பு', 'ఆధార్ e-KYC నవీకరణ'],
  ],
  healthBasis: [
    ['Priority / NFSA ration card household', 'राशन कार्ड परिवार', 'ரேஷன் கார்டு குடும்பம்', 'రేషన్ కార్డు కుటుంబం'],
    ['SECC 2011 beneficiary list', 'SECC 2011 लाभार्थी सूची', 'SECC 2011 பயனாளி பட்டியல்', 'SECC 2011 లబ్ధిదారుల జాబితా'],
    ['Senior citizen (70+ years)', 'वरिष्ठ नागरिक (70+ वर्ष)', 'மூத்த குடிமக்கள் (70+ வயது)', 'సీనియర్ సిటిజన్ (70+ ఏళ్లు)'],
  ],
  pensionType: [
    ['Old age pension (60+)', 'वृद्धावस्था पेंशन (60+)', 'முதியோர் ஓய்வூதியம் (60+)', 'వృద్ధాప్య పెన్షన్ (60+)'],
    ['Widow pension', 'विधवा पेंशन', 'விதவை ஓய்வூதியம்', 'వితంతు పెన్షన్'],
    ['Disability (Divyang) pension', 'दिव्यांग पेंशन', 'மாற்றுத்திறனாளி ஓய்வூதியம்', 'దివ్యాంగ పెన్షన్'],
  ],
  insurancePlan: [
    ['Both PMSBY and PMJJBY', 'PMSBY और PMJJBY दोनों', 'PMSBY மற்றும் PMJJBY இரண்டும்', 'PMSBY మరియు PMJJBY రెండూ'],
    ['PMSBY accident cover (₹20/year)', 'PMSBY दुर्घटना बीमा (₹20/वर्ष)', 'PMSBY விபத்துக் காப்பீடு (₹20/ஆண்டு)', 'PMSBY ప్రమాద బీమా (₹20/సంవత్సరం)'],
    ['PMJJBY life cover (₹436/year)', 'PMJJBY जीवन बीमा (₹436/वर्ष)', 'PMJJBY ஆயுள் காப்பீடு (₹436/ஆண்டு)', 'PMJJBY జీవిత బీమా (₹436/సంవత్సరం)'],
  ],
  bankAction: [
    ['New zero-balance account with RuPay card', 'रुपे कार्ड के साथ नया जीरो बैलेंस खाता', 'ரூபே அட்டையுடன் புதிய கணக்கு', 'రూపే కార్డుతో కొత్త జీరో బ్యాలెన్స్ ఖాతా'],
    ['Aadhaar DBT seeding for existing account', 'मौजूदा खाते में आधार डीबीटी सीडिंग', 'உள்ள கணக்கில் ஆதார் இணைப்பு', 'ఖాతాకు ఆధార్ DBT సీడింగ్'],
    ['RuPay debit card request', 'रुपे डेबिट कार्ड अनुरोध', 'ரூபே டெபிட் கார்டு கோரிக்கை', 'రూపే డెబిట్ కార్డు అభ్యర్థన'],
  ],
  maternityStage: [
    ['First child, MCP card registered', 'पहला शिशु, MCP कार्ड पंजीकृत', 'முதல் குழந்தை, MCP அட்டை பதிவு', 'మొదటి బిడ్డ, MCP కార్డు నమోదైంది'],
    ['Second child (girl), MCP card registered', 'दूसरी बेटी, MCP कार्ड पंजीकृत', 'இரண்டாவது பெண் குழந்தை, MCP பதிவு', 'రెండవ ఆడపిల్ల, MCP కార్డు నమోదైంది'],
  ],
  voterAction: [
    ['New voter registration (Form 6)', 'नया मतदाता पंजीकरण (फ़ॉर्म 6)', 'புதிய வாக்காளர் பதிவு (படிவம் 6)', 'కొత్త ఓటరు నమోదు (ఫారం 6)'],
    ['Correction of details (Form 8)', 'विवरण सुधार (फ़ॉर्म 8)', 'விவரத் திருத்தம் (படிவம் 8)', 'వివరాల సవరణ (ఫారం 8)'],
    ['Constituency / address shift', 'पता / क्षेत्र स्थानांतरण', 'முகவரி மாற்றம்', 'చిరునామా మార్పు'],
  ],
  panAction: [
    ['New PAN card using Aadhaar e-KYC', 'आधार ई-केवाईसी से नया पैन कार्ड', 'ஆதார் e-KYC மூலம் புதிய பான்', 'ఆధార్ e-KYC ద్వారా కొత్త పాన్ కార్డు'],
    ['PAN detail correction / reprint', 'पैन विवरण सुधार / रीप्रिंट', 'பான் திருத்தம் / மறு அச்சு', 'పాన్ సవరణ / రీప్రింట్'],
    ['Link existing PAN with Aadhaar', 'मौजूदा पैन को आधार से लिंक करना', 'பான் – ஆதார் இணைப்பு', 'పాన్ – ఆధార్ లింకింగ్'],
  ],
  certificateType: [
    ['Income certificate', 'आय प्रमाण पत्र', 'வருமானச் சான்றிதழ்', 'ఆదాయ ధృవీకరణ పత్రం'],
    ['Caste certificate', 'जाति प्रमाण पत्र', 'சாதிச் சான்றிதழ்', 'కుల ధృవీకరణ పత్రం'],
    ['Residence / Domicile certificate', 'निवास प्रमाण पत्र', 'இருப்பிடச் சான்றிதழ்', 'నివాస ధృవీకరణ పత్రం'],
    ['Birth / Death certificate', 'जन्म / मृत्यु प्रमाण पत्र', 'பிறப்பு / இறப்புச் சான்றிதழ்', 'జనన / మరణ ధృవీకరణ పత్రం'],
  ],
  gender: details.gender.options,
  category: details.category.options,
  aadhaarMobileLinked: details.aadhaarMobileLinked.options,
}

export const personalPromptOrder = ['guardianName', 'dob', 'gender', 'mobile', 'category', 'aadhaarMobileLinked']

const schemeChoiceAndTextFields = new Set([
  'cropDetails', 'housingStatus', 'electricityDetails', 'rationAction', 'healthBasis',
  'pensionType', 'insurancePlan', 'loanDetails', 'vendingDetails', 'bankAction',
  'girlChildDetails', 'maternityStage', 'educationDetails', 'voterAction', 'panAction', 'certificateType',
])

const aadhaarShape = /(?<!\p{Nd})(?:\p{Nd}{12}|\p{Nd}{4}[\p{Zs}\t\p{Pd}/.·]{1,6}\p{Nd}{4}[\p{Zs}\t\p{Pd}/.·]{1,6}\p{Nd}{4})(?!\p{Nd})/gu
const labeledAadhaar = /((?:\baadhaa?r\b|आधार|ஆதார்|ఆధార్)(?:\s+(?:card|कार्ड|அட்டை|కార్డ్|కార్డు))?(?:\s+(?:number|no\.?|नंबर|संख्या|எண்|నంబర్|సంఖ్య))?(?:\s+(?:is|है))?\s*[:=]?\s*)(\p{Nd}(?:[\p{Nd}\p{Zs}\t\p{Pd}/,·]*\p{Nd})?)/giu
const aadhaarMask = '•••• •••• ••••'

export function redact(text) {
  return text.replace(labeledAadhaar, (match, label, digits) =>
    (digits.match(/\p{Nd}/gu)?.length ?? 0) >= 12 ? label + aadhaarMask : match)
    .replace(aadhaarShape, aadhaarMask)
}

// Speech transcripts often have labels and clauses with no punctuation between them.
const fieldBoundary = /\s+(?=(?:my name is|name\s*:|my (?:village|town) is|(?:village|town|district|state)\s*(?:is\b|:)|(?:district|state)\s+\p{Lu}|i\s+(?:live in|am from|work as|need|want|would like)|i['’](?:m from|d like)|my trade is|that['’]s in|(?:occupation|trade|assistance)\s*:|household adults seeking work\s*:|(?:my|our) (?:family|household)\s+(?:owns|has|does not)|(?:crop details|housing status|electricity details|ration card request|eligibility basis|pension type|insurance plan|business and loan needed|vending details|account request|girl child details|maternity stage|education details|voter id request|pan request|certificate needed)\s*:|(?:father|mother|spouse|guardian)(?:'s|’s)?\s+name\s*:|(?:dob|date of birth|gender|mobile|phone|email|category|annual income|pin(?:\s*code)?|pan|ifsc)\s*:|(?:और\s+)?मुझे\s|मेरा नाम|मेरा (?:गाँव|गांव|शहर)|(?:ज़िला|जिला|राज्य)\s*:|(?:काम चाहने वाले वयस्क|काम|व्यवसाय|फसल विवरण|आवास स्थिति|बिजली विवरण|राशन कार्ड कार्य|पात्रता आधार|पेंशन प्रकार|बीमा योजना|व्यवसाय और ऋण|विक्रय विवरण|खाता अनुरोध|बालिका विवरण|मातृत्व चरण|शिक्षा विवरण|वोटर आईडी कार्य|पैन कार्य|प्रमाण पत्र प्रकार)\s*:|मेरे (?:परिवार के नाम|घर में)|என்\s+(?:பெயர்|கிராமம்|ஊர்|நகரம்)|(?<!என்\s)(?:பெயர்|கிராமம்|ஊர்|நகரம்|மாவட்டம்|மாநிலம்|வேலை|தொழில்|பயிர் விவரம்|வீட்டு நிலை|மின் விவரம்|ரேஷன் கார்டு கோரிக்கை|தகுதி அடிப்படை|ஓய்வூதிய வகை|காப்பீட்டுத் திட்டம்|தொழில் மற்றும் கடன்|விற்பனை விவரம்|கணக்கு கோரிக்கை|மகள் விவரம்|மகப்பேறு நிலை|கல்வி விவரம்|வாக்காளர் கோரிக்கை|பான் கோரிக்கை|சான்றிதழ் வகை)\s*:|எங்கள்\s+(?:குடும்பத்திற்கு|வீட்டில்)|வேலை தேடும் பெரியவர்கள்\s*:|(?:నా|మా)\s+(?:పేరు|గ్రామం|ఊరు|పట్టణం)|(?<!(?:నా|మా)\s)(?:పేరు|గ్రామం|ఊరు|పట్టణం|జిల్లా|రాష్ట్రం|పని|వృత్తి|పంట వివరాలు|ఇంటి స్థితి|విద్యుత్ వివరాలు|రేషన్ కార్డు అభ్యర్థన|అర్హత ఆధారం|పెన్షన్ రకం|బీమా పథకం|వ్యాపారం మరియు రుణం|వ్యాపార వివరాలు|ఖాతా అభ్యర్థన|పాప వివరాలు|మాతృత్వ దశ|విద్యా వివరాలు|ఓటరు అభ్యర్థన|పాన్ అభ్యర్థన|సర్టిఫికేట్ రకం)\s*:|మా\s+(?:కుటుంబానికి|ఇంట్లో)|పని కోరే వయోజనులు\s*:|(?:test )?aadhaar(?: number)?\s|(?:परीक्षण )?आधार(?: नंबर)?\s))/giu
const labelInValue = /\b(?:district|state|village|town|name|occupation|trade|crop details|housing status|electricity details|ration card request|eligibility basis|pension type|insurance plan|business and loan needed|vending details|account request|girl child details|maternity stage|education details|voter id request|pan request|certificate needed)\s*:|(?:ज़िला|जिला|राज्य|गाँव|गांव|शहर|काम|व्यवसाय|फसल विवरण|आवास स्थिति|बिजली विवरण|राशन कार्ड कार्य|पात्रता आधार|पेंशन प्रकार|बीमा योजना|व्यवसाय और ऋण|विक्रय विवरण|खाता अनुरोध|बालिका विवरण|मातृत्व चरण|शिक्षा विवरण|वोटर आईडी कार्य|पैन कार्य|प्रमाण पत्र प्रकार|மாவட்டம்|மாநிலம்|கிராமம்|ஊர்|நகரம்|பெயர்|வேலை|தொழில்|பயிர் விவரம்|வீட்டு நிலை|மின் விவரம்|ரேஷன் கார்டு கோரிக்கை|தகுதி அடிப்படை|ஓய்வூதிய வகை|காப்பீட்டுத் திட்டம்|தொழில் மற்றும் கடன்|விற்பனை விவரம்|கணக்கு கோரிக்கை|மகள் விவரம்|கல்வி விவரம்|வாக்காளர் கோரிக்கை|பான் கோரிக்கை|சான்றிதழ் வகை|జిల్లా|రాష్ట్రం|గ్రామం|ఊరు|పట్టణం|పేరు|పని|వృత్తి|పంట వివరాలు|ఇంటి స్థితి|విద్యుత్ వివరాలు|రేషన్ కార్డు అభ్యర్థన|అర్హత ఆధారం|పెన్షన్ రకం|బీమా పథకం|వ్యాపారం మరియు రుణం|వ్యాపార వివరాలు|ఖాతా అభ్యర్థన|పాప వివరాలు|విద్యా వివరాలు|ఓటరు అభ్యర్థన|పాన్ అభ్యర్థన|సర్టిఫికేట్ రకం)\s*:/iu

const patterns = {
  name: /(?:my name is|name\s*:|मेरा नाम|(?:என்\s+)?பெயர்\s*:?|(?:నా\s+)?పేరు\s*:?)\s+([^,.!?।;\n]+?)(?=\s+(?:है|हूँ|हूं)|\s+(?:and\s+)?i(?:\s+(?:am from|need|want)|['’]m from)\b|[,.!?।;\n]|$)/iu,
  district: /(?:district\s*(?:is\b|:)|(?:ज़िला|जिला)\s*(?::|है)?|மாவட்டம்\s*:?|జిల్లా\s*:?|district(?=\s+\p{L}))\s*([^,.!?।;\n]+)|(?:i live in [^,.!?।;\n]+? in |\bfrom )([^,.!?।;\n]+?)\s+district\b|([^,.!?।;\n]+?)\s+(?:ज़िले|जिले)\s+से/iu,
  village: /(?:my (?:village|town) is|i(?: am|['’]m) from|(?:village|town)\s*(?:is|:)|(?:मेरा\s+)?(?:गाँव|गांव|शहर)(?:\s+का\s+नाम)?|(?:என்\s+)?(?:கிராமம்|ஊர்|நகரம்)|(?:(?:నా|మా)\s+)?(?:గ్రామం|ఊరు|పట్టణం))\s*:?\s+([^,.!?।;\n]+?)(?=\s+है|\s+(?:and\s+)?i(?:\s+(?:am from|need|want)|['’]m from)\b|[,.!?।;\n]|$)|i live in\s+([^,.!?।;\n]+?)(?=\s+in\s+[^,.!?।;\n]+\s+district\b|[,.!?।;\n]|$)|मैं\s+([^,.!?।;\n]+?)\s+में\s+(?:रहती|रहता|रहते)\s+(?:हूँ|हूं|हैं)/iu,
  state: /(?:state\s*(?:is\b|:)|state(?=\s+\p{L})|राज्य\s*:?|மாநிலம்\s*:?|రాష్ట్రం\s*:?)\s+([^,.!?।;\n]+?)(?=\s+है|[,.!?।;\n]|$)|that['’]s in\s+([^,.!?।;\n]+)|(?:हम|मैं)\s+([^,.!?।;\n]+?)\s+में\s+(?:रहते हैं|रहती हूँ|रहता हूँ)/iu,
  land: /((?:my|our) family (?:does not own|owns) cultivable land|मेरे परिवार के नाम खेती की ज़मीन (?:नहीं )?है|எங்கள் குடும்பத்திற்கு விவசாய நிலம் (?:உள்ளது|இல்லை)|మా కుటుంబానికి వ్యవసాయ భూమి (?:ఉంది|లేదు))/iu,
  connection: /((?:my|our) household (?:does not have|has)(?: an?)? LPG connection|मेरे घर में एलपीजी कनेक्शन (?:नहीं )?है|எங்கள் வீட்டில் எல்பிஜி இணைப்பு (?:உள்ளது|இல்லை)|మా ఇంట్లో ఎల్పీజీ కనెక్షన్ (?:ఉంది|లేదు))/iu,
  household: /(?:household adults seeking work|काम चाहने वाले वयस्क|வேலை தேடும் பெரியவர்கள்|పని కోరే వయోజనులు)\s*:\s*([^.!?।;\n]+)/iu,
  occupation: /(?:i work as|my trade is|(?:occupation|trade)\s*:|काम\s*:|व्यवसाय\s*:|(?:வேலை|தொழில்)\s*:|(?:పని|వృత్తి)\s*:)\s*([^,.!?।;\n]+)/iu,
  cropDetails: /(?:crop details|फसल विवरण|பயிர் விவரம்|పంట వివరాలు)\s*:\s*([^.!?।;\n]+)/iu,
  housingStatus: /(?:housing status|आवास स्थिति|வீட்டு நிலை|ఇంటి స్థితి)\s*:\s*([^.!?।;\n]+)/iu,
  electricityDetails: /(?:electricity details|बिजली विवरण|மின் விவரம்|విద్యుత్ వివరాలు)\s*:\s*([^.!?।;\n]+)/iu,
  rationAction: /(?:ration card request|राशन कार्ड कार्य|ரேஷன் கார்டு கோரிக்கை|రేషన్ కార్డు అభ్యర్థన)\s*:\s*([^.!?।;\n]+)/iu,
  healthBasis: /(?:eligibility basis|पात्रता आधार|தகுதி அடிப்படை|అర్హత ఆధారం)\s*:\s*([^.!?।;\n]+)/iu,
  pensionType: /(?:pension type|पेंशन प्रकार|ஓய்வூதிய வகை|పెన్షన్ రకం)\s*:\s*([^.!?।;\n]+)/iu,
  insurancePlan: /(?:insurance plan|बीमा योजना|காப்பீட்டுத் திட்டம்|బీమా పథకం)\s*:\s*([^.!?।;\n]+)/iu,
  loanDetails: /(?:business and loan needed|व्यवसाय और ऋण|தொழில் மற்றும் கடன்|వ్యాపారం మరియు రుణం)\s*:\s*([^.!?।;\n]+)/iu,
  vendingDetails: /(?:vending details|विक्रय विवरण|விற்பனை விவரம்|వ్యాపార వివరాలు)\s*:\s*([^.!?।;\n]+)/iu,
  bankAction: /(?:account request|खाता अनुरोध|கணக்கு கோரிக்கை|ఖాతా అభ్యర్థన)\s*:\s*([^.!?।;\n]+)/iu,
  girlChildDetails: /(?:girl child details|बालिका विवरण|மகள் விவரம்|పాప వివరాలు)\s*:\s*([^.!?।;\n]+)/iu,
  maternityStage: /(?:maternity stage|मातृत्व चरण|மகப்பேறு நிலை|మాతృత్వ దశ)\s*:\s*([^.!?।;\n]+)/iu,
  educationDetails: /(?:education details|शिक्षा विवरण|கல்வி விவரம்|విద్యా వివరాలు)\s*:\s*([^.!?।;\n]+)/iu,
  voterAction: /(?:voter id request|वोटर आईडी कार्य|வாக்காளர் கோரிக்கை|ఓటరు అభ్యర్థన)\s*:\s*([^.!?।;\n]+)/iu,
  panAction: /(?:pan request|पैन कार्य|பான் கோரிக்கை|పాన్ అభ్యర్థన)\s*:\s*([^.!?।;\n]+)/iu,
  certificateType: /(?:certificate needed|प्रमाण पत्र प्रकार|சான்றிதழ் வகை|సర్టిఫికేట్ రకం)\s*:\s*([^.!?।;\n]+)/iu,
  need: /(?:i (?:need|want|would like)|i['’]d like|assistance\s*:)\s+([^,.!?।;\n]+)|मुझे\s+([^,.!?।;\n]+?)\s+चाहिए|எனக்கு\s+([^,.!?।;\n]+?)\s+வேண்டும்|నాకు\s+([^,.!?।;\n]+?)\s+కావాలి/iu,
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

export function interpret(text, previous, awaiting, origin, localeIndex = 0) {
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

  for (const [key, val] of Object.entries(readOptionalDetails(input))) {
    values[key] = { value: val, origin }
    recognized = true
  }
  for (const [key, val] of Object.entries(readPersonalAndIdentityDetails(input, localeIndex))) {
    values[key] = { value: val, origin }
    recognized = true
  }

  if (!recognized && ['land', 'connection'].includes(awaiting) &&
      /^(yes|no|हाँ|हां|नहीं|ஆம்|இல்லை|అవును|కాదు)[.!।]?$/iu.test(input)) {
    values[awaiting] = { value: input, origin }
    return values
  }
  if (!recognized && awaiting === 'household' && /\p{L}/u.test(input) && /\b\d{2,3}\b|[०-९௦-௯౦-౯]{2,3}/u.test(input) && input.length <= 180) {
    values.household = { value: input, origin }
    return values
  }
  if (!recognized && schemeChoiceAndTextFields.has(awaiting) && input.length <= 180 && !input.includes(aadhaarMask) &&
      !/^(?:unknown|don't know|don’t know|skip|पता नहीं|मालूम नहीं|தெரியாது|తెలియదు)[.!।]?$/iu.test(input)) {
    values[awaiting] = { value: input.replace(/[.!।]+$/u, '').trim(), origin }
    return values
  }
  if (!recognized && awaiting === 'mobile') {
    const cleanPhone = normalizeDigits(input).replace(/^\+?91/, '').replace(/\D/g, '')
    if (validateDetailValue('mobile', cleanPhone)) {
      values.mobile = { value: cleanPhone, origin }
      return values
    }
  }
  if (!recognized && awaiting === 'dob' && input.length <= 36 && /\d/.test(normalizeDigits(input))) {
    values.dob = { value: normalizeDigits(input).replace(/[.!।]+$/u, '').trim(), origin }
    return values
  }
  if (!recognized && awaiting === 'guardianName' && /^[\p{L}\p{M}][\p{L}\p{M}.'’ -]{1,70}$/u.test(input)) {
    values.guardianName = { value: input.replace(/[.!।]+$/u, '').trim(), origin }
    return values
  }
  if (!recognized && awaiting === 'aadhaarMobileLinked') {
    const clean = input.replace(/[.!।]+$/u, '').trim()
    const matchOption = details.aadhaarMobileLinked.options.find(pair => pair.some(opt => opt.toLowerCase() === clean.toLowerCase()))
    if (matchOption) {
      values.aadhaarMobileLinked = { value: matchOption[localeIndex], origin }
      return values
    }
    if (/^(yes|हाँ|हां|ஆம்|అవును)$/iu.test(clean)) {
      values.aadhaarMobileLinked = { value: details.aadhaarMobileLinked.options[0][localeIndex], origin }
      return values
    }
    if (/^(no|नहीं|இல்லை|కాదు)$/iu.test(clean)) {
      values.aadhaarMobileLinked = { value: details.aadhaarMobileLinked.options[1][localeIndex], origin }
      return values
    }
  }
  if (!recognized && asksForAddress) {
    const short = readShortPlace(input)
    if (short) values[awaiting] = { value: short, origin }
    return values
  }
  if (!recognized && awaiting && /^[\p{L}\p{M}][\p{L}\p{M}'’ -]{0,44}$/u.test(input)) {
    const titleCase = /^[\p{Lu}]/u.test(input) && !/^(I|We|Yes|No|Can|Could|Please|Hello|Hi|Thanks|Not)\b/u.test(input)
    const shortHindi = /^[\p{Script=Devanagari}\p{M}]+(?: [\p{Script=Devanagari}\p{M}]+){1,3}$/u.test(input) && !/^(मैं|मुझे|मेरे|नहीं|क्या|ठीक|पता)\s/u.test(input)
    const shortTamil = /^[\p{Script=Tamil}\p{M}]+(?: [\p{Script=Tamil}\p{M}]+){1,3}$/u.test(input) && !/^(நான்|எனக்கு|எங்கள்|இல்லை|என்ன|சரி|தெரியாது)\s/u.test(input)
    const shortTelugu = /^[\p{Script=Telugu}\p{M}]+(?: [\p{Script=Telugu}\p{M}]+){1,3}$/u.test(input) && !/^(నేను|నాకు|మా|కాదు|ఏమి|సరే|తెలియదు)\s/u.test(input)
    const singleWord = !input.includes(' ') && !/^(yes|no|okay|sure|हाँ|नहीं|ठीक|ஆம்|இல்லை|சரி|అవును|కాదు|సరే)$/iu.test(input)
    if (['need', 'occupation'].includes(awaiting) || (awaiting === 'name' && (titleCase || shortHindi || shortTamil || shortTelugu || singleWord))) {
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
  if (!values.need?.value.trim() || !findService(values.need.value)) return 'need'
  const priorities = values.village ? ['district', 'name'] : ['village', 'district', 'name']
  return priorities.find(field => !values[field]?.value.trim())
}

export function nextPersonalQuestion(values, skipped = []) {
  return personalPromptOrder.find(field => !skipped.includes(field) && !values[field]?.value?.trim())
}

export function captureMessage(message, memory, localeIndex = 0) {
  const text = redact(message.trim())
  const serviceId = memory.serviceId ?? findService(text)
  const values = interpret(text, memory.values, memory.question ?? 'need', 'conversation', localeIndex)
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
