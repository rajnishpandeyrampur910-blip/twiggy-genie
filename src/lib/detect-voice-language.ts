import type { VoiceLanguage } from "./voice-languages";

const scriptLanguages: readonly [RegExp, VoiceLanguage][] = [
  [/\p{Script=Bengali}/u, "bn-IN"], [/\p{Script=Telugu}/u, "te-IN"],
  [/\p{Script=Tamil}/u, "ta-IN"], [/\p{Script=Gujarati}/u, "gu-IN"],
  [/\p{Script=Kannada}/u, "kn-IN"], [/\p{Script=Malayalam}/u, "ml-IN"],
  [/\p{Script=Gurmukhi}/u, "pa-IN"], [/\p{Script=Arabic}/u, "ur-IN"],
];

const romanHints: readonly [RegExp, VoiceLanguage][] = [
  [/\b(kemon acho|kemon achhen)\b/i, "bn-IN"],
  [/\b(eppadi irukkeenga|eppadi irukkirai)\b/i, "ta-IN"],
  [/\b(ela unnaru|ela unnavu)\b/i, "te-IN"],
  [/\b(kase aahat|kay chalay)\b/i, "mr-IN"],
  [/\b(kem cho|kem chho)\b/i, "gu-IN"],
  [/\b(hegiddira|hegiddiraavu)\b/i, "kn-IN"],
  [/\b(sukhamano|sughamano)\b/i, "ml-IN"],
  [/\b(kiven ho|kiddaan ho)\b/i, "pa-IN"],
  [/\b(kaise ho|kaise hain|kya haal|kya chal raha)\b/i, "hi-IN"],
  [/\b(thamo|thamu)\b/i, "bn-IN"],
  [/\b(nillu|nilu|aagu)\b/i, "kn-IN"],
  [/\b(ruko|ruk jao|band karo|nahi dusra|nahin dusra)\b/i, "hi-IN"],
  [/\b(vanakkam|vanakam)\b/i, "ta-IN"],
  [/\b(sat sri akal|sat shri akal)\b/i, "pa-IN"],
  [/\b(adab|assalamualaikum|salaam)\b/i, "ur-IN"],
  [/\b(namaste|namaskar)\b/i, "hi-IN"],
  [/\b(pahije|dakhva|shodha|mazyasathi|mala|tujhyasathi)\b/i, "mr-IN"],
  [/\b(amar|amake|dekhau|khoje|ami chai)\b/i, "bn-IN"],
  [/\b(naaku|kavali|chupinchandi|ivvandi)\b/i, "te-IN"],
  [/\b(enakku|venum|kaattunga|sapadu)\b/i, "ta-IN"],
  [/\b(mane|joie|batavo|khorak)\b/i, "gu-IN"],
  [/\b(nanage|beku|torisi|oota)\b/i, "kn-IN"],
  [/\b(enikku|venam|kaanikkuka|bhakshanam)\b/i, "ml-IN"],
  [/\b(tusi|chahida|dasso|dikhao ji)\b/i, "pa-IN"],
  [/\b(mujhe|mujhko|chahiye|mangao|mangwao|dikhao|batao|jod|khana|khaana|karo|kar do|bina|kitna|bhook|ke saath|khaane|kuch khane|mann hai)\b/i, "hi-IN"],
];

/** Infer the reply language from text, using the supplied default for ambiguous input. */
export function detectVoiceLanguage(text: string, selected: VoiceLanguage): VoiceLanguage {
  if (/\p{Script=Devanagari}/u.test(text)) {
    if (/(मला|पाहिजे|दाखवा|शोधा|हवे|माझे|आणि|थांबा|थांब|कसे आहात|काय चाललं)/u.test(text)) return "mr-IN";
    if (/(मुझे|चाहिए|दिखाओ|जोड़|नमस्ते|कैसे हो|चल रहा)/u.test(text)) return "hi-IN";
    return selected === "mr-IN" ? "mr-IN" : "hi-IN";
  }
  for (const [pattern, language] of scriptLanguages) if (pattern.test(text)) return language;
  if (selected === "te-IN" && /\b(nillu|nilu|aagu)\b/i.test(text)) return "te-IN";
  // Recognize common Hinglish before checking English words.
  for (const [pattern, language] of romanHints) if (pattern.test(text)) return language;
  if (/\b(hello|hi|hey|thanks|find|show|please|add|order|want|recommend|suggest|under|with|my|food|meal|menu|track|cancel)\b/i.test(text)) return "en-IN";
  return selected;
}

export function isGreeting(text: string) {
  const greeting = text.trim().toLowerCase().replace(/[\p{P}\s]+$/gu, "");
  return /^(?:hello|hi|hey)(?: genie)?$/u.test(greeting) ||
    new Set(["नमस्ते", "नमस्कार", "হ্যালো", "নমস্কার", "నమస్కారం", "వణక్కం", "வணக்கம்",
      "નમસ્તે", "નમસ્કાર", "ನಮಸ್ಕಾರ", "നമസ്കാരം", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "سلام", "السلام علیکم",
      "namaste", "namaskar", "vanakkam", "vanakam", "sat sri akal", "sat shri akal", "salaam", "adab",
      "assalamualaikum"]).has(greeting);
}

export function isRomanized(text: string, language: VoiceLanguage) {
  return language !== "en-IN" && /[A-Za-z]/.test(text) && !/[\u0900-\u0dff\u0600-\u06ff]/u.test(text);
}

export function replyScriptInstruction(text: string, language: VoiceLanguage) {
  const hasLatin = /[A-Za-z]/.test(text);
  const hasNativeScript = /[\u0900-\u0dff\u0600-\u06ff]/u.test(text);
  if (language === "en-IN") return "Reply primarily in English and preserve any natural code switching in the user's message.";
  if (hasLatin && !hasNativeScript) {
    return language === "hi-IN"
      ? "Reply naturally in Romanized Hindi or Hinglish, using Latin script. Preserve the user's code switching."
      : "Reply in the user's language using Latin transliteration, matching the user's script.";
  }
  return "Reply in the user's language and original script. Preserve natural code switching.";
}
