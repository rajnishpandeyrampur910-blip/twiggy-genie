import type { VoiceLanguage } from "./voice-languages";

export type PickKey = "options" | "alternatives" | "noResults" | "clarify";
type Lines = readonly [string, string, string, string];
const keys: readonly PickKey[] = ["options", "alternatives", "noResults", "clarify"];

// Each line describes only what the catalog search actually found.
const native: Record<VoiceLanguage, Lines> = {
  "en-IN": [
    "Here are a few picks in {city} within your ₹{budget} budget. Which one sounds good?",
    "I didn’t find that exact match in {city}. These picks fit your ₹{budget} budget—any of them sound good?",
    "I couldn’t find an open option in {city} that fits your preferences and ₹{budget} budget. Want to try another cuisine or budget?",
    "What are you in the mood for? Here are a few ideas in {city} to get you started.",
  ],
  "hi-IN": [
    "जी, {city} में ₹{budget} के अंदर ये अच्छे विकल्प मिले हैं। कौन सा पसंद आया?",
    "जी, {city} में बिल्कुल वैसा नहीं मिला। ₹{budget} के अंदर ये अच्छे विकल्प हैं, कौन सा पसंद आया?",
    "अभी {city} में आपकी पसंद और ₹{budget} के बजट में कोई खुला विकल्प नहीं मिला। कोई और खाना या बजट आज़माएँ?",
    "आज क्या खाने का मन है? {city} के कुछ विकल्प देखिए।",
  ],
  "bn-IN": [
    "{city}-তে ₹{budget} বাজেটের মধ্যে কয়েকটা ভালো বিকল্প পেলাম। কোনটা পছন্দ হচ্ছে?",
    "{city}-তে একদম মনের মতো পেলাম না, তাই ₹{budget} বাজেটের মধ্যে এগুলো বেছে দিলাম। কোনটা ভালো লাগছে?",
    "{city}-তে আপনার পছন্দ আর ₹{budget} বাজেটের মধ্যে এখন খোলা কিছু পেলাম না। অন্য খাবার বা বাজেট দেখব?",
    "আজ কী খেতে ইচ্ছে করছে? {city}-র কয়েকটা বিকল্প দেখুন।",
  ],
  "mr-IN": [
    "{city} मध्ये ₹{budget} च्या बजेटमध्ये हे काही छान पर्याय मिळाले. कोणता आवडतोय?",
    "{city} मध्ये अगदी तसं मिळालं नाही, म्हणून ₹{budget} च्या आतले हे पर्याय निवडले. कोणता आवडेल?",
    "{city} मध्ये तुमच्या पसंतीत आणि ₹{budget} च्या बजेटमध्ये सध्या काही खुलं मिळालं नाही. दुसरं खाणं किंवा बजेट पाहू?",
    "आज काय खायचा मूड आहे? {city} मधले हे काही पर्याय पाहा.",
  ],
  "te-IN": [
    "{city}లో ₹{budget} బడ్జెట్‌లో కొన్ని మంచి ఎంపికలు దొరికాయి. ఏది నచ్చింది?",
    "{city}లో అచ్చంగా అలాంటిది దొరకలేదు, అందుకే ₹{budget} లోపు ఇవి ఎంచుకున్నాను. ఏది నచ్చుతుంది?",
    "{city}లో మీ అభిరుచికి, ₹{budget} బడ్జెట్‌కు సరిపోయే తెరిచిన చోటు ఇప్పుడు దొరకలేదు. ఇంకో వంటకం లేదా బడ్జెట్ చూద్దామా?",
    "ఈ రోజు ఏమి తినాలనుంది? {city}లో కొన్ని ఎంపికలు చూడండి.",
  ],
  "ta-IN": [
    "{city}ல் ₹{budget} பட்ஜெட்டுக்குள் சில நல்ல தேர்வுகள் கிடைத்தன. எது பிடித்திருக்கிறது?",
    "{city}ல் சரியாக அது கிடைக்கவில்லை, அதனால் ₹{budget}க்குள் இவற்றைத் தேர்ந்தெடுத்தேன். எது பிடிக்கும்?",
    "{city}ல் உங்கள் விருப்பத்திற்கும் ₹{budget} பட்ஜெட்டிற்கும் ஏற்ற திறந்த இடம் இப்போது கிடைக்கவில்லை. வேறு உணவு அல்லது பட்ஜெட் பார்க்கலாமா?",
    "இன்று என்ன சாப்பிட ஆசை? {city}ல் சில தேர்வுகளைப் பாருங்கள்.",
  ],
  "gu-IN": [
    "{city}માં ₹{budget}ના બજેટમાં આ થોડા સરસ વિકલ્પો મળ્યા. કયો ગમ્યો?",
    "{city}માં બિલકુલ એવું ન મળ્યું, એટલે ₹{budget}ની અંદર આ વિકલ્પો પસંદ કર્યા. કયો ગમશે?",
    "{city}માં તમારી પસંદ અને ₹{budget}ના બજેટમાં અત્યારે ખુલ્લો વિકલ્પ ન મળ્યો. બીજું ખાવાનું કે બજેટ જોઈએ?",
    "આજે શું ખાવાનું મન છે? {city}ના આ થોડા વિકલ્પો જુઓ.",
  ],
  "kn-IN": [
    "{city}ನಲ್ಲಿ ₹{budget} ಬಜೆಟ್ ಒಳಗೆ ಕೆಲವು ಚೆನ್ನಾದ ಆಯ್ಕೆಗಳು ಸಿಕ್ಕಿವೆ. ಯಾವುದು ಇಷ್ಟವಾಯಿತು?",
    "{city}ನಲ್ಲಿ ನಿಖರವಾಗಿ ಅದು ಸಿಗಲಿಲ್ಲ, ಹಾಗಾಗಿ ₹{budget} ಒಳಗಿನ ಇವುಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿದ್ದೇನೆ. ಯಾವುದು ಇಷ್ಟ?",
    "{city}ನಲ್ಲಿ ನಿಮ್ಮ ಇಷ್ಟಕ್ಕೆ ಮತ್ತು ₹{budget} ಬಜೆಟ್‌ಗೆ ಸರಿಹೊಂದುವ ತೆರೆದ ಆಯ್ಕೆ ಈಗ ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ತಿಂಡಿ ಅಥವಾ ಬಜೆಟ್ ನೋಡೋಣವೇ?",
    "ಇಂದು ಏನು ತಿನ್ನಬೇಕೆನಿಸುತ್ತಿದೆ? {city}ನ ಕೆಲವು ಆಯ್ಕೆಗಳನ್ನು ನೋಡಿ.",
  ],
  "ml-IN": [
    "{city}യിൽ ₹{budget} ബജറ്റിനുള്ളിൽ കുറച്ച് നല്ല വിഭവങ്ങൾ കിട്ടി. ഏതാണ് ഇഷ്ടമായത്?",
    "{city}യിൽ അതേപോലെ കിട്ടിയില്ല, അതുകൊണ്ട് ₹{budget}നുള്ളിൽ ഇവ തിരഞ്ഞെടുത്തു. ഏതാണ് ഇഷ്ടം?",
    "{city}യിൽ നിങ്ങളുടെ ഇഷ്ടത്തിനും ₹{budget} ബജറ്റിനും ചേരുന്ന തുറന്ന കട ഇപ്പോൾ കിട്ടിയില്ല. വേറെ ഭക്ഷണമോ ബജറ്റോ നോക്കാം?",
    "ഇന്ന് എന്താണ് കഴിക്കാൻ തോന്നുന്നത്? {city}യിലെ കുറച്ച് വിഭവങ്ങൾ നോക്കൂ.",
  ],
  "pa-IN": [
    "{city} ਵਿੱਚ ₹{budget} ਦੇ ਬਜਟ ਅੰਦਰ ਕੁਝ ਵਧੀਆ ਚੋਣਾਂ ਮਿਲੀਆਂ ਹਨ। ਕਿਹੜੀ ਪਸੰਦ ਆਈ?",
    "{city} ਵਿੱਚ ਬਿਲਕੁਲ ਉਹ ਨਹੀਂ ਮਿਲਿਆ, ਇਸ ਲਈ ₹{budget} ਅੰਦਰ ਇਹ ਚੋਣਾਂ ਲੱਭੀਆਂ ਹਨ। ਕਿਹੜੀ ਚੰਗੀ ਲੱਗੀ?",
    "{city} ਵਿੱਚ ਤੁਹਾਡੀ ਪਸੰਦ ਤੇ ₹{budget} ਦੇ ਬਜਟ ਅੰਦਰ ਹੁਣ ਕੋਈ ਖੁੱਲ੍ਹੀ ਚੋਣ ਨਹੀਂ ਮਿਲੀ। ਹੋਰ ਖਾਣਾ ਜਾਂ ਬਜਟ ਵੇਖੀਏ?",
    "ਅੱਜ ਕੀ ਖਾਣ ਦਾ ਮਨ ਹੈ? {city} ਦੀਆਂ ਇਹ ਕੁਝ ਚੋਣਾਂ ਵੇਖੋ।",
  ],
  "ur-IN": [
    "{city} میں ₹{budget} کے بجٹ میں یہ چند اچھے انتخاب ملے ہیں۔ کون سا پسند آیا؟",
    "{city} میں بالکل ویسا نہیں ملا، اس لیے ₹{budget} کے اندر یہ انتخاب چنے ہیں۔ کون سا اچھا لگے گا؟",
    "{city} میں آپ کی پسند اور ₹{budget} کے بجٹ میں ابھی کوئی کھلا انتخاب نہیں ملا۔ کوئی اور کھانا یا بجٹ دیکھیں؟",
    "آج کیا کھانے کا دل ہے؟ {city} کے یہ چند انتخاب دیکھیے۔",
  ],
};

const roman: Record<Exclude<VoiceLanguage, "en-IN">, Lines> = {
  "hi-IN": [
    "Bilkul, {city} mein ₹{budget} ke andar ye badhiya options mile hain. Kaunsa pasand aaya?",
    "Bilkul, {city} mein woh exact option nahi mila. ₹{budget} ke andar ye badhiya options hain—kaunsa pasand aaya?",
    "Abhi {city} mein aapki pasand aur ₹{budget} ke budget mein kuch khula nahi mila. Doosra khana ya budget dekhein?",
    "Aaj kya khane ka mann hai? {city} ke ye kuch options dekhiye.",
  ],
  "bn-IN": [
    "{city}-te ₹{budget} budget-er modhye kichhu bhalo option pelam. Konta pochondo hocche?",
    "{city}-te thik match pelam na, tai ₹{budget} budget-er modhye egulo bechhechi. Konta bhalo lagchhe?",
    "{city}-te apnar pochondo ar ₹{budget} budget-e ekhon khola kichhu pelam na. Onno khabar ba budget dekhbo?",
    "Aaj ki khete ichchhe korchhe? {city}-r ei option-gulo dekhun.",
  ],
  "mr-IN": [
    "{city} madhye ₹{budget} budgetmadhe he chhan paryay milale. Konta avadla?",
    "{city} madhye agdi tasa milala nahi, mhanun ₹{budget} madhle he paryay nivadle. Konta avdel?",
    "{city} madhye tumchya pasantit ani ₹{budget} budgetmadhe ata ughada paryay milala nahi. Dusre khane kiwa budget pahu?",
    "Aaj kay khaycha aahe? {city} madhle he paryay paha.",
  ],
  "te-IN": [
    "{city} lo ₹{budget} budget-lo konni manchi options dorikaayi. Edi nachchindi?",
    "{city} lo alantidi dorakaledu, anduke ₹{budget} lopu ivvi enchukunnaanu. Edi baaguntundi?",
    "{city} lo mee abhiruchiki, ₹{budget} budget-ki ippudu open option dorakaledu. Vero vantakam leda budget chuddaama?",
    "Ee roju emi tinalanundi? {city} lo ee options chudandi.",
  ],
  "ta-IN": [
    "{city}-la ₹{budget} budget-kulla sila nalla options kidaichirukku. Edhu pidichirukku?",
    "{city}-la exact-a kidaikkala, adhanaala ₹{budget}-kulla ivatrai therndhen. Edhu nalla irukkum?",
    "{city}-la ungal viruppathukkum ₹{budget} budget-kkum ippo open option kidaikkala. Vera saappadu allathu budget paarkkalaama?",
    "Indru enna saappida thonudhu? {city}-la indha options-ai paarunga.",
  ],
  "gu-IN": [
    "{city} ma ₹{budget} budget ma aa saras options malya. Kayo gamyo?",
    "{city} ma bilkul evu na malyu, etle ₹{budget} ni andar aa pasand karya. Kayo gamse?",
    "{city} ma tamari pasand ane ₹{budget} budget ma atyare khullo option nathi malyo. Biju khavanu ke budget joie?",
    "Aaje shu khavanu man chhe? {city} na aa options juo.",
  ],
  "kn-IN": [
    "{city}-nalli ₹{budget} budget olage kelavu chennada options sikkive. Yavudu ishta aaytu?",
    "{city}-nalli ade sigalilla, haagaagi ₹{budget} olagina ivannu aayke maadiddene. Yavudu ishta?",
    "{city}-nalli nimma ishtakke mattu ₹{budget} budget-ge sarihonduva open option iga sigalilla. Bere oota athava budget nodona?",
    "Indu enu tinnabekanisuttide? {city}-na ee options nodi.",
  ],
  "ml-IN": [
    "{city}-il ₹{budget} budget-il kurachu nalla options kitti. Ethaanu ishtam?",
    "{city}-il athupole kittiyilla, athukondu ₹{budget}-inullil ivayokke thiranjeduthu. Ethaanu ishtam?",
    "{city}-il ningalude ishtathinum ₹{budget} budget-inum cherunna open option ippol kittiyilla. Vere bhakshanamo budget-o nokkaam?",
    "Innu enthaanu kazhikkan thonnunnathu? {city}-ile ee options nookku.",
  ],
  "pa-IN": [
    "{city} vich ₹{budget} budget de andar eh vadhiya options mile ne. Kehda pasand aaya?",
    "{city} vich bilkul oh nahi milya, is layi ₹{budget} de andar eh chune ne. Kehda changa lagga?",
    "{city} vich tuhadi pasand te ₹{budget} budget vich hun koi khulla option nahi milya. Hor khana jaan budget vekhiye?",
    "Ajj ki khan da mann hai? {city} de eh options vekho.",
  ],
  "ur-IN": [
    "{city} mein ₹{budget} ke budget mein ye achhe options mile hain. Kaunsa pasand aaya?",
    "{city} mein bilkul waisa nahi mila, is liye ₹{budget} ke andar ye chune hain. Kaunsa achha lagega?",
    "{city} mein aapki pasand aur ₹{budget} ke budget mein abhi koi khula option nahi mila. Koi aur khana ya budget dekhein?",
    "Aaj kya khane ka dil hai? {city} ke ye options dekhiye.",
  ],
};

export function friendlyPicks(language: VoiceLanguage, key: PickKey, romanized: boolean) {
  const lines = romanized && language !== "en-IN" ? roman[language] : native[language];
  return lines[keys.indexOf(key)];
}

export function isPickKey(key: string): key is PickKey {
  return keys.some((candidate) => candidate === key);
}
