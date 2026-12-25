/**
 * What people fill in stays in English and Hindi together, whatever language the page is in:
 * the passport portal only takes English, so answers have to come back in English.
 */
export type Bilingual = readonly [english: string, hindi: string]

export const both = ([english, hindi]: Bilingual) => `${english} / ${hindi}`

export const MESSAGE = {
  greeting: ['Hi Kartik, I need help with', 'नमस्ते कार्तिक, मुझे इसमें मदद चाहिए'],
  answerIn: [
    'Please answer in English, spelled as in your passport.',
    'कृपया जवाब अंग्रेज़ी में लिखें, स्पेलिंग पासपोर्ट जैसी रखें।',
  ],
  documents: ['I will send photos or PDFs of', 'मैं इनकी फ़ोटो या PDF भेजूँगा/भेजूँगी'],
  note: ['Hi Kartik, I need help with a passport form.', 'नमस्ते कार्तिक, मुझे पासपोर्ट फ़ॉर्म में मदद चाहिए।'],
  name: ['Name', 'नाम'],
  phone: ['Phone', 'फ़ोन'],
  service: ['Help with', 'किस काम में मदद'],
  city: ['City', 'शहर'],
  time: ['Good time to talk', 'बात करने का सही समय'],
} satisfies Record<string, Bilingual>

export const QUESTIONS = {
  reason: ['Reason (expiring, full, damaged or lost)', 'कारण (अवधि ख़त्म होने वाली, पन्ने भर गए, ख़राब या खो गया)'],
  name: ['Full name (as in passport)', 'पूरा नाम (पासपोर्ट के अनुसार)'],
  birth: ['Date and place of birth', 'जन्म की तारीख़ और स्थान'],
  parents: ["Father's and mother's names", 'पिता और माता के नाम'],
  spouse: ['Married? If yes, name of husband or wife', 'शादीशुदा? अगर हाँ, तो पति या पत्नी का नाम'],
  changes: ['Anything to change (name, address, spouse)', 'क्या कुछ बदलना है (नाम, पता, पति/पत्नी का नाम)'],
  addressIndia: [
    'Address in India (house, village or town, district, state, PIN code)',
    'भारत का पता (मकान, गाँव या शहर, ज़िला, राज्य, पिन कोड)',
  ],
  police: ['Police station for that address', 'उस पते का पुलिस थाना'],
  mobileIndia: ['Indian mobile number for that address', 'उस पते के लिए भारतीय मोबाइल नंबर'],
  addressItaly: ['Address in Italy', 'इटली का पता'],
  emergency: ['Emergency contact (name, address, mobile)', 'आपातकालीन संपर्क (नाम, पता, मोबाइल)'],
  email: ['Your email', 'आपका ईमेल'],
  firstOrRenewal: ['First passport or renewal', 'पहला पासपोर्ट या रिन्यू'],
  childName: ["Child's full name", 'बच्चे का पूरा नाम'],
  childBirth: ["Child's date and place of birth", 'बच्चे के जन्म की तारीख़ और स्थान'],
  father: ["Father's name and nationality", 'पिता का नाम और नागरिकता'],
  mother: ["Mother's name and nationality", 'माता का नाम और नागरिकता'],
  parentEmail: ["Parent's email", 'माता या पिता का ईमेल'],
  pccCountry: ['Country that needs the PCC', 'किस देश के लिए PCC चाहिए'],
  pccPurpose: ['Purpose (visa, job, residence, citizenship)', 'उद्देश्य (वीज़ा, नौकरी, निवास, नागरिकता)'],
  work: ['Education and job', 'पढ़ाई और काम'],
  newNationality: ['New nationality', 'नई नागरिकता'],
  citizenDate: ['Date you became a citizen', 'नई नागरिकता मिलने की तारीख़'],
  spouseNationality: [
    'Married? If yes, name and nationality of husband or wife',
    'शादीशुदा? अगर हाँ, तो पति या पत्नी का नाम और नागरिकता',
  ],
  passportStatus: ['What happened to your passport (lost, expired, damaged)', 'पासपोर्ट का क्या हुआ (खो गया, तारीख़ ख़त्म, ख़राब)'],
  travel: ['Why and when you need to travel to India', 'भारत क्यों और कब जाना है'],
  gepDate: ['Date of your Global Entry application', 'Global Entry आवेदन की तारीख़'],
  origin: ['Country of origin', 'मूल देश'],
  looks: ['Height, eye colour, hair colour', 'क़द, आँखों का रंग, बालों का रंग'],
  stayInIndia: ['How long you lived in India', 'भारत में कितने साल रहे'],
  visits: ['Countries you will visit, and why', 'किन देशों में जाना है और क्यों'],
  officialType: ['Diplomatic or official? First or renewal?', 'डिप्लोमैटिक या ऑफ़िशियल? पहला या रिन्यू?'],
  organisation: ['Job and organisation', 'पद और दफ़्तर का नाम'],
  appointmentFor: ['What the appointment is for', 'अपॉइंटमेंट किस काम के लिए है'],
  appointmentAction: ['Book, change or cancel?', 'बुक करना है, बदलना है या रद्द करना है?'],
  dates: ['Dates and times that suit you', 'आपके लिए सही तारीख़ें और समय'],
} satisfies Record<string, Bilingual>

export type QuestionId = keyof typeof QUESTIONS
