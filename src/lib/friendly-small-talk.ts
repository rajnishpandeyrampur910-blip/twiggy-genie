import type { VoiceLanguage } from "./voice-languages";
import { isRomanized } from "./detect-voice-language";

const moodChecks = [
  /^(?:(?:hello|hey|hi) )?how (?:are you(?: doing)?|is it going|s your day(?: going)?)$/i,
  /^(?:(?:hello|hey|hi) )?(?:kaise ho|kaise hain|kya haal hai|kya chal raha hai)(?: (?:kya chal raha hai|kaise ho))?$/i,
  /^(?:(?:hello|hey|hi) )?(?:kemon acho|kemon achhen|eppadi irukkeenga|eppadi irukkirai|ela unnaru|ela unnavu|kase aahat|kay chalay|kem cho|kem chho|hegiddira|hegiddiraavu|sukhamano|sughamano|kiven ho|kiddaan ho)$/i,
  /^(?:(?:हेलो|हैलो|नमस्ते) )?(?:कैसे हो|कैसे हैं|क्या हाल है|क्या चल रहा है)(?: (?:क्या चल रहा है|कैसे हो))?$/u,
  /^(?:(?:হ্যালো|নমস্কার) )?কেমন (?:আছো|আছেন|আছ)$/u,
  /^(?:(?:ஹலோ|வணக்கம்) )?எப்படி (?:இருக்கீங்க|இருக்கிறீர்கள்|இருக்கிறாய்)$/u,
  /^(?:(?:హలో|నమస్కారం) )?ఎలా (?:ఉన్నారు|ఉన్నావు|ఉన్నారండి)$/u,
  /^(?:(?:हॅलो|नमस्कार) )?(?:कसे आहात|कसा आहेस|काय चाललं आहे)$/u,
  /^(?:(?:હેલો|નમસ્તે) )?કેમ (?:છો|છે|છે તમે)$/u,
  /^(?:(?:ಹಲೋ|ನಮಸ್ಕಾರ) )?ಹೇಗಿದ್ದೀ(?:ರಾ|ರಿ)$/u,
  /^(?:(?:ഹലോ|നമസ്കാരം) )?സുഖമാണോ$/u,
  /^(?:(?:ਹੈਲੋ|ਸਤ ਸ੍ਰੀ ਅਕਾਲ) )?ਕਿਵੇਂ (?:ਹੋ|ਓ)$/u,
  /^(?:(?:سلام|ہیلو) )?(?:آپ کیسے ہیں|کیسے ہو)$/u,
];

const replies: Record<VoiceLanguage, [string, string]> = {
  "en-IN": ["Hey! I’m doing well, thanks for asking. How’s your day going, and what sounds good to eat?", ""],
  "hi-IN": ["अरे नमस्ते! मैं बढ़िया हूँ, आप कैसे हैं? आज क्या खाने का मन है?", "Arre namaste! Main badhiya hoon, aap kaise hain? Aaj kya khane ka mann hai?"],
  "bn-IN": ["নমস্কার! আমি ভালো আছি, আপনি কেমন আছেন? আজ কী খেতে ইচ্ছে করছে বলুন?", "Nomoshkar! Ami bhalo achhi, apni kemon achhen? Aaj ki khete ichchhe korchhe bolun?"],
  "mr-IN": ["नमस्कार! मी मजेत आहे, तुम्ही कसे आहात? आज काय खायचं आहे?", "Namaskar! Mi majet aahe, tumhi kase aahat? Aaj kay khaycha aahe?"],
  "te-IN": ["నమస్కారం! నేను బాగున్నాను, మీరు ఎలా ఉన్నారు? ఈరోజు ఏం తినాలనిపిస్తోంది?", "Namaskaram! Nenu baagunnanu, meeru ela unnaru? Ee roju em tinalanipistondi?"],
  "ta-IN": ["வணக்கம்! நான் நல்லா இருக்கேன், நீங்க எப்படி இருக்கீங்க? இன்னைக்கு என்ன சாப்பிடலாம்?", "Vanakkam! Naan nallaa irukken, neenga eppadi irukkeenga? Innaikku enna saappidalaam?"],
  "gu-IN": ["નમસ્તે! હું મજામાં છું, તમે કેમ છો? આજે શું જમવાનું મન છે?", "Namaste! Hu maja ma chhu, tame kem cho? Aaje shu jamvanu man chhe?"],
  "kn-IN": ["ನಮಸ್ಕಾರ! ನಾನು ಚೆನ್ನಾಗಿದ್ದೀನಿ, ನೀವು ಹೇಗಿದ್ದೀರಾ? ಇವತ್ತು ಏನು ತಿನ್ನೋಕೆ ಇಷ್ಟ?", "Namaskara! Naanu chennagiddeeni, neevu hegiddira? Ivattu enu tinnoke ishta?"],
  "ml-IN": ["നമസ്കാരം! എനിക്ക് സുഖമാണ്, നിങ്ങൾക്ക് സുഖമാണോ? ഇന്ന് എന്താണ് കഴിക്കാൻ തോന്നുന്നത്?", "Namaskaaram! Enikku sukhamaanu, ningalkku sukhamaano? Innu enthaanu kazhikkaan thonnunnathu?"],
  "pa-IN": ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਵਧੀਆ ਹਾਂ, ਤੁਸੀਂ ਦੱਸੋ ਕਿਵੇਂ ਹੋ? ਅੱਜ ਕੀ ਖਾਣ ਦਾ ਮਨ ਹੈ?", "Sat sri akaal! Main vadhiya haan, tusi dasso kiven ho? Ajj ki khan da mann hai?"],
  "ur-IN": ["سلام! میں ٹھیک ہوں، آپ سنائیں کیسے ہیں؟ آج کیا کھانے کا دل ہے؟", "Salaam! Main theek hoon, aap sunayein kaise hain? Aaj kya khane ka dil hai?"],
};

export function friendlySmallTalk(text: string, language: VoiceLanguage) {
  const clean = text.toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, " ").trim();
  if (!moodChecks.some((pattern) => pattern.test(clean))) return null;
  return replies[language][isRomanized(text, language) ? 1 : 0];
}
