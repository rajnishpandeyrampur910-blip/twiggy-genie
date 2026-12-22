import type { VoiceLanguage } from "./voice-languages";
import { romanMessages, romanStatuses } from "./voice-roman-messages";
import { friendlyPicks, isPickKey, type PickKey } from "./friendly-picks";

const english = {
  review: "Your order is ready to review. Take a look below and confirm when you’re happy with it.",
  placed: "Your order’s in! You can follow it in the tracker.",
  cancelled: "Your order has been cancelled.",
  status: "Your order {order} is {status}.",
  orderId: "Which order do you mean? Share the order ID and I’ll look it up.",
  added: "I’ve added {quantity} × {dish} from {restaurant} to your cart. Your total is ₹{total}.",
  conflict: "Your cart has food from another restaurant. Clear it first if you’d like to switch.",
  budget: "That would take your cart over ₹{budget}. Try a smaller quantity or adjust your cart.",
  catalogError: "I’m having trouble loading the menu right now. Your cart hasn’t changed.",
  cartError: "I couldn’t load your cart just now. Could you try again?",
  quantity: "How many would you like? Choose a number from 1 to 99.",
  actionError: "I couldn’t finish that just now. Please check your cart or order details and try again.",
  previewReady: "Your order is ready to review. Take a look and confirm when you’re ready.",
  addedCart: "It’s in your cart!",
} as const;

export type MessageKey = keyof typeof english | PickKey;
export type Messages = Record<Exclude<MessageKey, PickKey>, string>;
const romanHindi: Messages = {
  review: "Neeche apna order dekh lijiye, aur sab theek lage toh confirm kar dijiye.",
  placed: "Aapka order ho gaya! Tracker mein uski khabar milti rahegi.", cancelled: "Aapka order cancel ho gaya hai.",
  status: "Order {order} ki status {status} hai.", orderId: "Track ya cancel karne ke liye order ID batayein.",
  added: "{restaurant} se {quantity} × {dish} cart mein daal diya. Ab total ₹{total} hai.",
  conflict: "Cart mein doosre restaurant ka khana hai. Naye restaurant se add karne se pehle cart clear kijiye.",
  budget: "Is quantity se ₹{budget} ka budget cross hoga. Doosra option chuniye ya cart badaliye.",
  catalogError: "Abhi restaurant list nahi mil rahi. Aapka cart nahi badla hai.",
  cartError: "Abhi cart nahi padh paaya. Phir try kijiye.", quantity: "1 se 99 ke beech quantity chuniye.",
  actionError: "Ye kaam poora nahi hua. Cart, preferences ya order ki details check kijiye.",
  previewReady: "Aapka order preview taiyar hai. Dekh kar confirm kijiye.",
  addedCart: "Dish aapke cart mein add ho gayi hai.",
};
const translations: Record<Exclude<VoiceLanguage, "en-IN">, Messages> = {
  "hi-IN": {
    review: "नीचे अपना ऑर्डर देखें और तैयार होने पर पुष्टि करें।",
    placed: "आपका ऑर्डर दे दिया गया है।", cancelled: "आपका ऑर्डर रद्द कर दिया गया है।",
    status: "ऑर्डर {order} की स्थिति {status} है।", orderId: "कृपया ट्रैक या रद्द करने के लिए ऑर्डर आईडी बताएं।",
    added: "{restaurant} से {quantity} × {dish} कार्ट में जोड़ दिया। कुल ₹{total}।",
    conflict: "कार्ट में दूसरे रेस्तराँ का सामान है। दूसरे रेस्तराँ से जोड़ने से पहले कार्ट खाली करें।",
    budget: "इस मात्रा से ₹{budget} की सीमा पार होगी। कोई विकल्प चुनें या कार्ट बदलें।",
    catalogError: "अभी रेस्तराँ की सूची नहीं मिल सकी। आपका कार्ट नहीं बदला है।",
    cartError: "अभी कार्ट नहीं पढ़ सका। फिर कोशिश करें।", quantity: "कृपया 1 से 99 के बीच मात्रा चुनें।",
    actionError: "यह काम पूरा नहीं हो सका। कार्ट, पसंद या ऑर्डर की जानकारी जाँचें।",
    previewReady: "आपका ऑर्डर प्रीव्यू तैयार है। देखकर पुष्टि करें।",
    addedCart: "व्यंजन आपके कार्ट में जोड़ दिया गया है।",
  },
  "bn-IN": {
    review: "নিচে অর্ডারটি দেখে প্রস্তুত হলে নিশ্চিত করুন।",
    placed: "আপনার অর্ডার দেওয়া হয়েছে।", cancelled: "আপনার অর্ডার বাতিল করা হয়েছে।",
    status: "অর্ডার {order} এর অবস্থা {status}।", orderId: "ট্র্যাক বা বাতিল করতে অর্ডার আইডি দিন।",
    added: "{restaurant} থেকে {quantity} × {dish} কার্টে যোগ হয়েছে। মোট ₹{total}।",
    conflict: "কার্টে অন্য রেস্তোরাঁর খাবার আছে। অন্য রেস্তোরাঁ থেকে যোগ করার আগে কার্ট খালি করুন।",
    budget: "এই পরিমাণে ₹{budget} সীমা ছাড়িয়ে যাবে। অন্য বিকল্প বেছে নিন বা কার্ট বদলান।",
    catalogError: "এখন রেস্তোরাঁর তালিকা পাওয়া যাচ্ছে না। কার্ট বদলায়নি।",
    cartError: "এখন কার্ট পড়া যাচ্ছে না। আবার চেষ্টা করুন।", quantity: "১ থেকে ৯৯ এর মধ্যে পরিমাণ বেছে নিন।",
    actionError: "কাজটি সম্পন্ন হয়নি। কার্ট, পছন্দ বা অর্ডারের তথ্য দেখুন।",
    previewReady: "অর্ডারের প্রিভিউ তৈরি। দেখে নিশ্চিত করুন।",
    addedCart: "খাবারটি আপনার কার্টে যোগ হয়েছে।",
  },
  "mr-IN": {
    review: "खाली ऑर्डर तपासा आणि तयार झाल्यावर पुष्टी करा.",
    placed: "तुमची ऑर्डर दिली आहे.", cancelled: "तुमची ऑर्डर रद्द केली आहे.",
    status: "ऑर्डर {order} ची स्थिती {status} आहे.", orderId: "ट्रॅक किंवा रद्द करण्यासाठी ऑर्डर आयडी द्या.",
    added: "{restaurant} मधून {quantity} × {dish} कार्टमध्ये जोडले. एकूण ₹{total}.",
    conflict: "कार्टमध्ये दुसऱ्या रेस्टॉरंटचे पदार्थ आहेत. दुसरीकडून जोडण्यापूर्वी कार्ट रिकामे करा.",
    budget: "या प्रमाणामुळे ₹{budget} मर्यादा ओलांडली जाईल. दुसरा पर्याय निवडा किंवा कार्ट बदला.",
    catalogError: "सध्या रेस्टॉरंटची यादी मिळाली नाही. कार्ट बदललेले नाही.",
    cartError: "सध्या कार्ट वाचता आले नाही. पुन्हा प्रयत्न करा.", quantity: "१ ते ९९ दरम्यान प्रमाण निवडा.",
    actionError: "हे पूर्ण करता आले नाही. कार्ट, पसंती किंवा ऑर्डर तपासा.",
    previewReady: "ऑर्डरचे पूर्वावलोकन तयार आहे. तपासून पुष्टी करा.",
    addedCart: "पदार्थ तुमच्या कार्टमध्ये जोडला आहे.",
  },
  "te-IN": {
    review: "కింద మీ ఆర్డర్‌ను చూసి సిద్ధంగా ఉన్నప్పుడు నిర్ధారించండి.",
    placed: "మీ ఆర్డర్ పెట్టబడింది.", cancelled: "మీ ఆర్డర్ రద్దు చేయబడింది.",
    status: "ఆర్డర్ {order} స్థితి {status}.", orderId: "ట్రాక్ చేయడానికి లేదా రద్దు చేయడానికి ఆర్డర్ ఐడీ ఇవ్వండి.",
    added: "{restaurant} నుండి {quantity} × {dish} కార్ట్‌కు జోడించాను. మొత్తం ₹{total}.",
    conflict: "కార్ట్‌లో వేరే రెస్టారెంట్ వంటకాలు ఉన్నాయి. మరొక రెస్టారెంట్ నుండి చేర్చే ముందు కార్ట్ ఖాళీ చేయండి.",
    budget: "ఈ పరిమాణంతో ₹{budget} పరిమితి దాటుతుంది. మరో ఎంపిక ఎంచుకోండి లేదా కార్ట్ మార్చండి.",
    catalogError: "ప్రస్తుతం రెస్టారెంట్ల జాబితా అందుబాటులో లేదు. మీ కార్ట్ మారలేదు.",
    cartError: "ప్రస్తుతం కార్ట్ చదవలేకపోయాను. మళ్లీ ప్రయత్నించండి.", quantity: "1 నుండి 99 మధ్య పరిమాణం ఎంచుకోండి.",
    actionError: "ఈ పని పూర్తి కాలేదు. కార్ట్, అభిరుచులు లేదా ఆర్డర్ వివరాలు చూడండి.",
    previewReady: "ఆర్డర్ ప్రివ్యూ సిద్ధంగా ఉంది. చూసి నిర్ధారించండి.",
    addedCart: "వంటకం మీ కార్ట్‌కు జోడించబడింది.",
  },
  "ta-IN": {
    review: "கீழே உங்கள் ஆர்டரைப் பார்த்து தயாரானதும் உறுதிப்படுத்துங்கள்.",
    placed: "உங்கள் ஆர்டர் செய்யப்பட்டது.", cancelled: "உங்கள் ஆர்டர் ரத்து செய்யப்பட்டது.",
    status: "ஆர்டர் {order} நிலை {status}.", orderId: "கண்காணிக்க அல்லது ரத்து செய்ய ஆர்டர் ஐடியைத் தரவும்.",
    added: "{restaurant} இலிருந்து {quantity} × {dish} கூடையில் சேர்க்கப்பட்டது. மொத்தம் ₹{total}.",
    conflict: "கூடையில் வேறு உணவகத்தின் உணவுகள் உள்ளன. வேறு உணவகத்திலிருந்து சேர்க்கும் முன் கூடையை காலி செய்யுங்கள்.",
    budget: "இந்த அளவு ₹{budget} வரம்பை மீறும். வேறு தேர்வை எடுக்கவும் அல்லது கூடையை மாற்றவும்.",
    catalogError: "இப்போது உணவகப் பட்டியல் கிடைக்கவில்லை. உங்கள் கூடை மாறவில்லை.",
    cartError: "இப்போது கூடையைப் படிக்க முடியவில்லை. மீண்டும் முயலுங்கள்.", quantity: "1 முதல் 99 வரை அளவைத் தேர்ந்தெடுக்கவும்.",
    actionError: "இதை முடிக்க முடியவில்லை. கூடை, விருப்பங்கள் அல்லது ஆர்டர் விவரங்களைச் சரிபார்க்கவும்.",
    previewReady: "ஆர்டர் முன்னோட்டம் தயாராக உள்ளது. பார்த்து உறுதிப்படுத்துங்கள்.",
    addedCart: "உணவு உங்கள் கூடையில் சேர்க்கப்பட்டது.",
  },
  "gu-IN": {
    review: "નીચે તમારો ઓર્ડર જુઓ અને તૈયાર હો ત્યારે પુષ્ટિ કરો.",
    placed: "તમારો ઓર્ડર મૂકવામાં આવ્યો છે.", cancelled: "તમારો ઓર્ડર રદ થયો છે.",
    status: "ઓર્ડર {order} ની સ્થિતિ {status} છે.", orderId: "ટ્રેક કે રદ કરવા ઓર્ડર આઈડી આપો.",
    added: "{restaurant} થી {quantity} × {dish} કાર્ટમાં ઉમેર્યું. કુલ ₹{total}.",
    conflict: "કાર્ટમાં બીજી રેસ્ટોરન્ટની વાનગીઓ છે. બીજી જગ્યાથી ઉમેરતાં પહેલાં કાર્ટ ખાલી કરો.",
    budget: "આ જથ્થાથી ₹{budget} મર્યાદા વટાવાશે. બીજો વિકલ્પ પસંદ કરો અથવા કાર્ટ બદલો.",
    catalogError: "હાલ રેસ્ટોરન્ટની યાદી મળી નથી. તમારું કાર્ટ બદલાયું નથી.",
    cartError: "હાલ કાર્ટ વાંચી શક્યો નથી. ફરી પ્રયાસ કરો.", quantity: "1 થી 99 વચ્ચે જથ્થો પસંદ કરો.",
    actionError: "આ કામ પૂરું થયું નથી. કાર્ટ, પસંદગી અથવા ઓર્ડરની વિગતો તપાસો.",
    previewReady: "ઓર્ડરનું પૂર્વાવલોકન તૈયાર છે. જોઈને પુષ્ટિ કરો.",
    addedCart: "વાનગી તમારા કાર્ટમાં ઉમેરાઈ છે.",
  },
  "kn-IN": {
    review: "ಕೆಳಗಿನ ಆರ್ಡರ್ ನೋಡಿ ಸಿದ್ಧವಾದಾಗ ದೃಢೀಕರಿಸಿ.",
    placed: "ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ.", cancelled: "ನಿಮ್ಮ ಆರ್ಡರ್ ರದ್ದು ಮಾಡಲಾಗಿದೆ.",
    status: "ಆರ್ಡರ್ {order} ಸ್ಥಿತಿ {status}.", orderId: "ಟ್ರ್ಯಾಕ್ ಅಥವಾ ರದ್ದು ಮಾಡಲು ಆರ್ಡರ್ ಐಡಿ ನೀಡಿ.",
    added: "{restaurant} ನಿಂದ {quantity} × {dish} ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿದೆ. ಒಟ್ಟು ₹{total}.",
    conflict: "ಕಾರ್ಟ್‌ನಲ್ಲಿ ಬೇರೆ ರೆಸ್ಟೋರೆಂಟ್‌ನ ಆಹಾರವಿದೆ. ಮತ್ತೊಂದರಿಂದ ಸೇರಿಸುವ ಮೊದಲು ಕಾರ್ಟ್ ಖಾಲಿ ಮಾಡಿ.",
    budget: "ಈ ಪ್ರಮಾಣದಿಂದ ₹{budget} ಮಿತಿ ಮೀರುತ್ತದೆ. ಬೇರೆ ಆಯ್ಕೆ ಆರಿಸಿ ಅಥವಾ ಕಾರ್ಟ್ ಬದಲಿಸಿ.",
    catalogError: "ಈಗ ರೆಸ್ಟೋರೆಂಟ್ ಪಟ್ಟಿ ಸಿಗಲಿಲ್ಲ. ನಿಮ್ಮ ಕಾರ್ಟ್ ಬದಲಾಗಿಲ್ಲ.",
    cartError: "ಈಗ ಕಾರ್ಟ್ ಓದಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", quantity: "1 ರಿಂದ 99 ರ ನಡುವೆ ಪ್ರಮಾಣ ಆರಿಸಿ.",
    actionError: "ಇದನ್ನು ಪೂರ್ಣಗೊಳಿಸಲಾಗಲಿಲ್ಲ. ಕಾರ್ಟ್, ಇಷ್ಟಗಳು ಅಥವಾ ಆರ್ಡರ್ ವಿವರ ಪರಿಶೀಲಿಸಿ.",
    previewReady: "ಆರ್ಡರ್ ಪೂರ್ವವೀಕ್ಷಣೆ ಸಿದ್ಧವಾಗಿದೆ. ನೋಡಿ ದೃಢೀಕರಿಸಿ.",
    addedCart: "ಖಾದ್ಯವನ್ನು ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.",
  },
  "ml-IN": {
    review: "താഴെ ഓർഡർ പരിശോധിച്ച് തയ്യാറാകുമ്പോൾ സ്ഥിരീകരിക്കുക.",
    placed: "നിങ്ങളുടെ ഓർഡർ നൽകി.", cancelled: "നിങ്ങളുടെ ഓർഡർ റദ്ദാക്കി.",
    status: "ഓർഡർ {order} ന്റെ നില {status} ആണ്.", orderId: "ട്രാക്ക് ചെയ്യാനോ റദ്ദാക്കാനോ ഓർഡർ ഐഡി നൽകുക.",
    added: "{restaurant} ൽ നിന്ന് {quantity} × {dish} കാർട്ടിൽ ചേർത്തു. ആകെ ₹{total}.",
    conflict: "കാർട്ടിൽ മറ്റൊരു റെസ്റ്റോറന്റിലെ വിഭവങ്ങളുണ്ട്. മറ്റൊന്നിൽ നിന്ന് ചേർക്കും മുമ്പ് കാർട്ട് കാലിയാക്കുക.",
    budget: "ഈ അളവ് ₹{budget} പരിധി കടക്കും. മറ്റൊരു ഓപ്ഷൻ തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ കാർട്ട് മാറ്റുക.",
    catalogError: "ഇപ്പോൾ റെസ്റ്റോറന്റ് പട്ടിക ലഭ്യമല്ല. കാർട്ട് മാറിയിട്ടില്ല.",
    cartError: "ഇപ്പോൾ കാർട്ട് വായിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.", quantity: "1 മുതൽ 99 വരെ അളവ് തിരഞ്ഞെടുക്കുക.",
    actionError: "ഇത് പൂർത്തിയാക്കാനായില്ല. കാർട്ട്, ഇഷ്ടങ്ങൾ അല്ലെങ്കിൽ ഓർഡർ വിവരങ്ങൾ പരിശോധിക്കുക.",
    previewReady: "ഓർഡർ പ്രിവ്യൂ തയ്യാറാണ്. പരിശോധിച്ച് സ്ഥിരീകരിക്കുക.",
    addedCart: "വിഭവം നിങ്ങളുടെ കാർട്ടിൽ ചേർത്തു.",
  },
  "pa-IN": {
    review: "ਹੇਠਾਂ ਆਪਣਾ ਆਰਡਰ ਵੇਖੋ ਅਤੇ ਤਿਆਰ ਹੋਣ 'ਤੇ ਪੁਸ਼ਟੀ ਕਰੋ।",
    placed: "ਤੁਹਾਡਾ ਆਰਡਰ ਦੇ ਦਿੱਤਾ ਗਿਆ ਹੈ।", cancelled: "ਤੁਹਾਡਾ ਆਰਡਰ ਰੱਦ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
    status: "ਆਰਡਰ {order} ਦੀ ਸਥਿਤੀ {status} ਹੈ।", orderId: "ਟ੍ਰੈਕ ਜਾਂ ਰੱਦ ਕਰਨ ਲਈ ਆਰਡਰ ਆਈਡੀ ਦੱਸੋ।",
    added: "{restaurant} ਤੋਂ {quantity} × {dish} ਕਾਰਟ ਵਿੱਚ ਜੋੜਿਆ। ਕੁੱਲ ₹{total}।",
    conflict: "ਕਾਰਟ ਵਿੱਚ ਹੋਰ ਰੈਸਟੋਰੈਂਟ ਦੇ ਪਕਵਾਨ ਹਨ। ਦੂਜੀ ਥਾਂ ਤੋਂ ਜੋੜਨ ਤੋਂ ਪਹਿਲਾਂ ਕਾਰਟ ਖਾਲੀ ਕਰੋ।",
    budget: "ਇਸ ਮਾਤਰਾ ਨਾਲ ₹{budget} ਹੱਦ ਪਾਰ ਹੋਵੇਗੀ। ਹੋਰ ਵਿਕਲਪ ਚੁਣੋ ਜਾਂ ਕਾਰਟ ਬਦਲੋ।",
    catalogError: "ਹੁਣ ਰੈਸਟੋਰੈਂਟਾਂ ਦੀ ਸੂਚੀ ਨਹੀਂ ਮਿਲੀ। ਕਾਰਟ ਨਹੀਂ ਬਦਲਿਆ।",
    cartError: "ਹੁਣ ਕਾਰਟ ਨਹੀਂ ਪੜ੍ਹ ਸਕਿਆ। ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ।", quantity: "1 ਤੋਂ 99 ਵਿਚਕਾਰ ਮਾਤਰਾ ਚੁਣੋ।",
    actionError: "ਇਹ ਕੰਮ ਪੂਰਾ ਨਹੀਂ ਹੋਇਆ। ਕਾਰਟ, ਪਸੰਦ ਜਾਂ ਆਰਡਰ ਦੇ ਵੇਰਵੇ ਵੇਖੋ।",
    previewReady: "ਆਰਡਰ ਦੀ ਝਲਕ ਤਿਆਰ ਹੈ। ਵੇਖ ਕੇ ਪੁਸ਼ਟੀ ਕਰੋ।",
    addedCart: "ਪਕਵਾਨ ਤੁਹਾਡੇ ਕਾਰਟ ਵਿੱਚ ਜੋੜਿਆ ਗਿਆ ਹੈ।",
  },
  "ur-IN": {
    review: "نیچے اپنا آرڈر دیکھیں اور تیار ہونے پر تصدیق کریں۔",
    placed: "آپ کا آرڈر دے دیا گیا ہے۔", cancelled: "آپ کا آرڈر منسوخ کر دیا گیا ہے۔",
    status: "آرڈر {order} کی حالت {status} ہے۔", orderId: "ٹریک یا منسوخ کرنے کے لیے آرڈر آئی ڈی بتائیں۔",
    added: "{restaurant} سے {quantity} × {dish} کارٹ میں شامل کیا۔ کل ₹{total}۔",
    conflict: "کارٹ میں دوسرے ریستوران کی چیزیں ہیں۔ دوسرے ریستوران سے شامل کرنے سے پہلے کارٹ خالی کریں۔",
    budget: "اس مقدار سے ₹{budget} کی حد بڑھ جائے گی۔ دوسرا انتخاب کریں یا کارٹ بدلیں۔",
    catalogError: "ابھی ریستورانوں کی فہرست نہیں ملی۔ آپ کا کارٹ نہیں بدلا۔",
    cartError: "ابھی کارٹ نہیں پڑھ سکا۔ دوبارہ کوشش کریں۔", quantity: "1 سے 99 کے درمیان مقدار منتخب کریں۔",
    actionError: "یہ کام مکمل نہیں ہوا۔ کارٹ، پسند یا آرڈر کی تفصیل دیکھیں۔",
    previewReady: "آرڈر کا پیش منظر تیار ہے۔ دیکھ کر تصدیق کریں۔",
    addedCart: "کھانا آپ کے کارٹ میں شامل کر دیا گیا ہے۔",
  },
};

export function localMessage(language: VoiceLanguage, key: MessageKey, values: Record<string, string | number> = {}, romanized = false) {
  const template = isPickKey(key) ? friendlyPicks(language, key, romanized) :
    language === "hi-IN" && romanized ? romanHindi[key] :
    romanized && language !== "en-IN" && language !== "hi-IN" ? romanMessages[language][key] :
    language === "en-IN" ? english[key] : translations[language][key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

const greetings: Record<VoiceLanguage, [string, string]> = {
  "en-IN": ["Hello! What would you like to eat today?", "Hello! What would you like to eat today?"],
  "hi-IN": ["नमस्ते! आज आप क्या खाना चाहेंगे?", "Namaste! Aaj aap kya khana chahenge?"],
  "bn-IN": ["নমস্কার! আজ আপনি কী খেতে চান?", "Nomoshkar! Aaj apni ki khete chan?"],
  "mr-IN": ["नमस्कार! आज तुम्हाला काय खायला आवडेल?", "Namaskar! Aaj tumhala kay khayla avdel?"],
  "te-IN": ["నమస్కారం! ఈ రోజు మీరు ఏమి తినాలనుకుంటున్నారు?", "Namaskaram! Ee roju meeru emi tinalanukuntunnaru?"],
  "ta-IN": ["வணக்கம்! இன்று நீங்கள் என்ன சாப்பிட விரும்புகிறீர்கள்?", "Vanakkam! Indru neengal enna saappida virumbugireergal?"],
  "gu-IN": ["નમસ્તે! આજે તમે શું ખાવા માંગો છો?", "Namaste! Aaje tame shu khava mango cho?"],
  "kn-IN": ["ನಮಸ್ಕಾರ! ಇಂದು ನೀವು ಏನು ತಿನ್ನಲು ಬಯಸುತ್ತೀರಿ?", "Namaskara! Indu neevu enu tinnalu bayasuttiri?"],
  "ml-IN": ["നമസ്കാരം! ഇന്ന് എന്താണ് കഴിക്കാൻ ആഗ്രഹിക്കുന്നത്?", "Namaskaram! Innu enthaanu kazhikkaan aagrahikkunnathu?"],
  "pa-IN": ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਅੱਜ ਤੁਸੀਂ ਕੀ ਖਾਣਾ ਚਾਹੋਗੇ?", "Sat sri akal! Ajj tusi ki khana chahoge?"],
  "ur-IN": ["سلام! آج آپ کیا کھانا چاہیں گے؟", "Salaam! Aaj aap kya khana chahenge?"],
};

export function localGreeting(language: VoiceLanguage, romanized: boolean) {
  return greetings[language][romanized ? 1 : 0];
}

const statuses = {
  "en-IN": ["placed", "accepted", "preparing", "out for delivery", "delivered", "cancelled"],
  "hi-IN": ["दर्ज", "स्वीकृत", "तैयार हो रहा है", "डिलीवरी पर", "डिलीवर", "रद्द"],
  "bn-IN": ["দেওয়া হয়েছে", "গৃহীত", "তৈরি হচ্ছে", "ডেলিভারির পথে", "পৌঁছেছে", "বাতিল"],
  "mr-IN": ["नोंदवली", "स्वीकारली", "तयार होत आहे", "वितरणासाठी निघाली", "पोहोचली", "रद्द"],
  "te-IN": ["నమోదైంది", "ఆమోదించారు", "తయారవుతోంది", "డెలివరీలో ఉంది", "చేరింది", "రద్దైంది"],
  "ta-IN": ["பதிவானது", "ஏற்கப்பட்டது", "தயாராகிறது", "விநியோகத்தில்", "வழங்கப்பட்டது", "ரத்து"],
  "gu-IN": ["નોંધાયો", "સ્વીકારાયો", "તૈયાર થઈ રહ્યો છે", "ડિલિવરી પર", "પહોંચ્યો", "રદ"],
  "kn-IN": ["ದಾಖಲಾಯಿತು", "ಸ್ವೀಕರಿಸಲಾಗಿದೆ", "ತಯಾರಾಗುತ್ತಿದೆ", "ವಿತರಣೆಯಲ್ಲಿದೆ", "ತಲುಪಿದೆ", "ರದ್ದು"],
  "ml-IN": ["രേഖപ്പെടുത്തി", "അംഗീകരിച്ചു", "തയ്യാറാകുന്നു", "വിതരണത്തിലാണ്", "എത്തി", "റദ്ദാക്കി"],
  "pa-IN": ["ਦਰਜ", "ਮਨਜ਼ੂਰ", "ਤਿਆਰ ਹੋ ਰਿਹਾ ਹੈ", "ਡਿਲਿਵਰੀ ਲਈ ਰਵਾਨਾ", "ਪਹੁੰਚਿਆ", "ਰੱਦ"],
  "ur-IN": ["درج", "منظور", "تیار ہو رہا ہے", "ترسیل پر", "پہنچ گیا", "منسوخ"],
} satisfies Record<VoiceLanguage, readonly string[]>;

export function voiceOrderStatus(language: VoiceLanguage, status: string, romanized = false) {
  const index = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].indexOf(status);
  if (romanized && language !== "en-IN") return romanStatuses[language][index] ?? status.toLowerCase().replaceAll("_", " ");
  return statuses[language][index] ?? status.toLowerCase().replaceAll("_", " ");
}
