export const voiceLanguages = [
  { code: "en-IN", label: "English", name: "Indian English" },
  { code: "hi-IN", label: "हिन्दी", name: "Hindi" },
  { code: "bn-IN", label: "বাংলা", name: "Bengali" },
  { code: "mr-IN", label: "मराठी", name: "Marathi" },
  { code: "te-IN", label: "తెలుగు", name: "Telugu" },
  { code: "ta-IN", label: "தமிழ்", name: "Tamil" },
  { code: "gu-IN", label: "ગુજરાતી", name: "Gujarati" },
  { code: "kn-IN", label: "ಕನ್ನಡ", name: "Kannada" },
  { code: "ml-IN", label: "മലയാളം", name: "Malayalam" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ", name: "Punjabi" },
  { code: "ur-IN", label: "اردو", name: "Urdu" },
] as const;

export const voiceLanguageCodes = [
  "en-IN", "hi-IN", "bn-IN", "mr-IN", "te-IN", "ta-IN", "gu-IN", "kn-IN", "ml-IN", "pa-IN", "ur-IN",
] as const;
export type VoiceLanguage = (typeof voiceLanguageCodes)[number];

export function voiceLanguageName(code: VoiceLanguage) {
  return voiceLanguages.find((language) => language.code === code)!.name;
}
