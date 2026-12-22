import type { VoiceLanguage } from "./voice-languages";
import { isRomanized } from "./detect-voice-language";
import { normalizeFoodTerms } from "./food-terms";

// Common phrases help the offline catalog understand spoken requests. Unknown
// scripts are handled with a clarification instead of guessing an action.
const phrases: Record<Exclude<VoiceLanguage, "en-IN">, Record<string, string>> = {
  "hi-IN": {
    "कार्ट में जोड़ो": "add", "जोड़ दो": "add", "जोड़ें": "add", "ऑर्डर करो": "order",
    "ऑर्डर दिखाओ": "preview", "रद्द करो": "cancel", "ट्रैक करो": "track",
    "ढूंढो": "find", "दिखाओ": "show", "चाहिए": "want", "कृपया": "please",
    "शाकाहारी": "vegetarian", "जैन": "jain", "बिरयानी": "biryani", "डोसा": "dosa",
    "पनीर": "paneer", "चावल": "rice", "इडली": "idli", "थाली": "thali", "चिकन": "chicken",
    "दक्षिण भारतीय": "south indian", "बजट": "budget", "से कम": "under",
    "मुझे": "me", "एक": "one", "खाना": "food", "के लिए": "for", "में": "", "का": "", "की": "",
  },
  "bn-IN": {
    "কার্টে যোগ করো": "add", "যোগ করুন": "add", "অর্ডার করো": "order",
    "অর্ডার দেখাও": "preview", "বাতিল করো": "cancel", "ট্র্যাক করো": "track",
    "খুঁজে দাও": "find", "দেখাও": "show", "চাই": "want", "দয়া করে": "please",
    "নিরামিষ": "vegetarian", "জৈন": "jain", "বিরিয়ানি": "biryani", "দোসা": "dosa",
    "পনির": "paneer", "ভাত": "rice", "ইডলি": "idli", "থালি": "thali", "চিকেন": "chicken",
    "দক্ষিণ ভারতীয়": "south indian", "বাজেট": "budget", "এর কম": "under",
    "আমাকে": "me", "একটি": "one", "খাবার": "food", "এর জন্য": "for", "আমি": "i",
  },
  "mr-IN": {
    "कार्टमध्ये जोडा": "add", "जोडा": "add", "ऑर्डर करा": "order",
    "ऑर्डर दाखवा": "preview", "रद्द करा": "cancel", "ट्रॅक करा": "track",
    "शोधा": "find", "दाखवा": "show", "हवे": "want", "कृपया": "please",
    "शाकाहारी": "vegetarian", "जैन": "jain", "बिर्याणी": "biryani", "डोसा": "dosa",
    "पनीर": "paneer", "भात": "rice", "इडली": "idli", "थाळी": "thali", "चिकन": "chicken",
    "दक्षिण भारतीय": "south indian", "बजेट": "budget", "पेक्षा कमी": "under",
    "मला": "me", "एक": "one", "जेवण": "food", "साठी": "for",
  },
  "te-IN": {
    "కార్ట్‌లో జోడించండి": "add", "జోడించండి": "add", "ఆర్డర్ చేయండి": "order",
    "ఆర్డర్ చూపించండి": "preview", "రద్దు చేయండి": "cancel", "ట్రాక్ చేయండి": "track",
    "వెతకండి": "find", "చూపించండి": "show", "కావాలి": "want", "దయచేసి": "please",
    "శాకాహార": "vegetarian", "జైన్": "jain", "బిర్యానీ": "biryani", "దోసె": "dosa",
    "పనీర్": "paneer", "అన్నం": "rice", "ఇడ్లీ": "idli", "థాలీ": "thali", "చికెన్": "chicken",
    "దక్షిణ భారతీయ": "south indian", "బడ్జెట్": "budget", "కంటే తక్కువ": "under",
    "నాకు": "me", "ఒక": "one", "భోజనం": "food", "కోసం": "for",
  },
  "ta-IN": {
    "கூடையில் சேர்": "add", "சேர்க்கவும்": "add", "ஆர்டர் செய்யுங்கள்": "order",
    "ஆர்டரை காட்டு": "preview", "ரத்து செய்": "cancel", "கண்காணி": "track",
    "தேடு": "find", "காட்டு": "show", "வேண்டும்": "want", "தயவுசெய்து": "please",
    "சைவ": "vegetarian", "ஜெயின்": "jain", "பிரியாணி": "biryani", "தோசை": "dosa",
    "பனீர்": "paneer", "சாதம்": "rice", "இட்லி": "idli", "தாலி": "thali", "சிக்கன்": "chicken",
    "தென்னிந்திய": "south indian", "பட்ஜெட்": "budget", "குறைவாக": "under",
    "எனக்கு": "me", "ஒரு": "one", "உணவு": "food", "க்காக": "for",
  },
  "gu-IN": {
    "કાર્ટમાં ઉમેરો": "add", "ઉમેરો": "add", "ઓર્ડર કરો": "order",
    "ઓર્ડર બતાવો": "preview", "રદ કરો": "cancel", "ટ્રેક કરો": "track",
    "શોધો": "find", "બતાવો": "show", "જોઈએ": "want", "કૃપા કરીને": "please",
    "શાકાહારી": "vegetarian", "જૈન": "jain", "બિરયાની": "biryani", "ઢોસા": "dosa",
    "પનીર": "paneer", "ભાત": "rice", "ઇડલી": "idli", "થાળી": "thali", "ચિકન": "chicken",
    "દક્ષિણ ભારતીય": "south indian", "બજેટ": "budget", "થી ઓછું": "under",
    "મને": "me", "એક": "one", "ખોરાક": "food", "માટે": "for",
  },
  "kn-IN": {
    "ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ": "add", "ಸೇರಿಸಿ": "add", "ಆರ್ಡರ್ ಮಾಡಿ": "order",
    "ಆರ್ಡರ್ ತೋರಿಸಿ": "preview", "ರದ್ದು ಮಾಡಿ": "cancel", "ಟ್ರ್ಯಾಕ್ ಮಾಡಿ": "track",
    "ಹುಡುಕಿ": "find", "ತೋರಿಸಿ": "show", "ಬೇಕು": "want", "ದಯವಿಟ್ಟು": "please",
    "ಸಸ್ಯಾಹಾರಿ": "vegetarian", "ಜೈನ್": "jain", "ಬಿರಿಯಾನಿ": "biryani", "ದೋಸೆ": "dosa",
    "ಪನೀರ್": "paneer", "ಅನ್ನ": "rice", "ಇಡ್ಲಿ": "idli", "ಥಾಲಿ": "thali", "ಚಿಕನ್": "chicken",
    "ದಕ್ಷಿಣ ಭಾರತೀಯ": "south indian", "ಬಜೆಟ್": "budget", "ಕ್ಕಿಂತ ಕಡಿಮೆ": "under",
    "ನನಗೆ": "me", "ಒಂದು": "one", "ಊಟ": "food", "ಗಾಗಿ": "for",
  },
  "ml-IN": {
    "കാർട്ടിൽ ചേർക്കുക": "add", "ചേർക്കുക": "add", "ഓർഡർ ചെയ്യുക": "order",
    "ഓർഡർ കാണിക്കുക": "preview", "റദ്ദാക്കുക": "cancel", "ട്രാക്ക് ചെയ്യുക": "track",
    "തിരയുക": "find", "കാണിക്കുക": "show", "വേണം": "want", "ദയവായി": "please",
    "സസ്യാഹാര": "vegetarian", "ജെയിൻ": "jain", "ബിരിയാണി": "biryani", "ദോശ": "dosa",
    "പനീർ": "paneer", "ചോറ്": "rice", "ഇഡലി": "idli", "താലി": "thali", "ചിക്കൻ": "chicken",
    "ദക്ഷിണേന്ത്യൻ": "south indian", "ബജറ്റ്": "budget", "കുറവ്": "under",
    "എനിക്ക്": "me", "ഒരു": "one", "ഭക്ഷണം": "food", "വേണ്ടി": "for",
  },
  "pa-IN": {
    "ਕਾਰਟ ਵਿੱਚ ਜੋੜੋ": "add", "ਜੋੜੋ": "add", "ਆਰਡਰ ਕਰੋ": "order",
    "ਆਰਡਰ ਦਿਖਾਓ": "preview", "ਰੱਦ ਕਰੋ": "cancel", "ਟ੍ਰੈਕ ਕਰੋ": "track",
    "ਲੱਭੋ": "find", "ਦਿਖਾਓ": "show", "ਚਾਹੀਦਾ": "want", "ਕਿਰਪਾ ਕਰਕੇ": "please",
    "ਸ਼ਾਕਾਹਾਰੀ": "vegetarian", "ਜੈਨ": "jain", "ਬਿਰਯਾਨੀ": "biryani", "ਡੋਸਾ": "dosa",
    "ਪਨੀਰ": "paneer", "ਚੌਲ": "rice", "ਇਡਲੀ": "idli", "ਥਾਲੀ": "thali", "ਚਿਕਨ": "chicken",
    "ਦੱਖਣੀ ਭਾਰਤੀ": "south indian", "ਬਜਟ": "budget", "ਤੋਂ ਘੱਟ": "under",
    "ਮੈਨੂੰ": "me", "ਇੱਕ": "one", "ਖਾਣਾ": "food", "ਲਈ": "for",
  },
  "ur-IN": {
    "کارٹ میں شامل کریں": "add", "شامل کریں": "add", "آرڈر کریں": "order",
    "آرڈر دکھائیں": "preview", "منسوخ کریں": "cancel", "ٹریک کریں": "track",
    "ڈھونڈیں": "find", "دکھائیں": "show", "چاہیے": "want", "براہ کرم": "please",
    "سبزی خور": "vegetarian", "جین": "jain", "بریانی": "biryani", "ڈوسا": "dosa",
    "پنیر": "paneer", "چاول": "rice", "اڈلی": "idli", "تھالی": "thali", "چکن": "chicken",
    "جنوبی بھارتی": "south indian", "بجٹ": "budget", "سے کم": "under",
    "مجھے": "me", "ایک": "one", "کھانا": "food", "کے لیے": "for",
  },
};

const romanPhrases: Record<Exclude<VoiceLanguage, "en-IN" | "hi-IN">, Record<string, string>> = {
  "bn-IN": { "amar": "me", "amake": "me", "dekhau": "show", "khoje dao": "find", "chai": "want", "bhaat": "rice", "jog koro": "add" },
  "mr-IN": { "mala": "me", "pahije": "want", "dakhva": "show", "shodha": "find", "joda": "add", "bhaat": "rice", "sathi": "for" },
  "te-IN": { "naaku": "me", "kavali": "want", "chupinchandi": "show", "ivvandi": "show", "jodinchandi": "add", "annam": "rice", "kosam": "for" },
  "ta-IN": { "enakku": "me", "venum": "want", "kaattunga": "show", "thedunga": "find", "serkkavum": "add", "saapadu": "food", "saadam": "rice" },
  "gu-IN": { "mane": "me", "joie": "want", "batavo": "show", "shodho": "find", "umero": "add", "khorak": "food", "bhaat": "rice" },
  "kn-IN": { "nanage": "me", "beku": "want", "torisi": "show", "huduki": "find", "serisi": "add", "oota": "food", "anna": "rice" },
  "ml-IN": { "enikku": "me", "venam": "want", "kaanikkuka": "show", "thirayuka": "find", "cherkkuka": "add", "bhakshanam": "food", "choru": "rice" },
  "pa-IN": { "tusi": "you", "chahida": "want", "dasso": "show", "dikhao ji": "show", "labho": "find", "jodo": "add", "khana": "food" },
  "ur-IN": { "mujhe": "me", "chahiye": "want", "dikhayein": "show", "dhoondein": "find", "shamil karein": "add", "khana": "food", "chawal": "rice" },
};

const romanNegation = /\b(?:nako|nakoch|vaddu|vendam|beda|nahi|nahin|na|mat)\b/i;

export function normalizeLocalVoiceQuery(input: string, language: VoiceLanguage) {
  if (language === "en-IN") return { text: input, understood: true };
  const digitStarts = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x06f0, 0x0660];
  let text = normalizeFoodTerms(input).replace(/\p{Nd}/gu, (digit) => {
    const code = digit.charCodeAt(0);
    const start = digitStarts.find((value) => code >= value && code < value + 10);
    return start === undefined ? digit : String(code - start);
  });
  if (language === "hi-IN") {
    if (/\b(?:nahi|nahin|mat)\b/i.test(text)) return { text, understood: false };
    const spokenAction = /\b(?:jod do|jod dijiye)\b/i.test(text) ? "add" : /\bmangao\b/i.test(text) ? "order" : "";
    text = text.replace(/\b(?:jod do|jod dijiye)\b/gi, " ")
      .replace(/\bmangao\b/gi, " ").replace(/\bdikhao\b/gi, "show")
      .replace(/\bchahiye\b/gi, "want").replace(/\bkhana\b/gi, "food")
      .replace(/\bmujhe\b/gi, "me").replace(/\bbatao\b/gi, "show")
      .replace(/\bse kam\b/gi, "under").replace(/\bkaro\b/gi, "");
    if (spokenAction) text = spokenAction + " " + text;
  } else if (isRomanized(input, language)) {
    if (romanNegation.test(text)) return { text, understood: false };
    const phrases = Object.entries(romanPhrases[language]).sort(([a], [b]) => b.length - a.length);
    for (const [phrase, replacement] of phrases) {
      text = text.replace(new RegExp("\\b" + phrase + "\\b", "gi"), replacement);
    }
  }
  let action = "";
  const entries = Object.entries(phrases[language]).sort(([a], [b]) => b.length - a.length);
  for (const [phrase, replacement] of entries) {
    if (!text.includes(phrase)) continue;
    if (["add", "order", "preview", "cancel", "track", "find", "show"].includes(replacement) && !action) action = replacement;
    text = text.split(phrase).join(" " + replacement + " ");
  }
  // Put spoken verb phrases first for the existing conservative action parser.
  if (action && ["add", "order", "preview", "cancel", "track"].includes(action)) {
    text = action + " " + text.replace(new RegExp("\\b" + action + "\\b", "i"), " ");
  }
  text = text.replace(/\s+/g, " ").trim();
  return { text, understood: !/[\u0900-\u0dff\u0600-\u06ff]/u.test(text) };
}
