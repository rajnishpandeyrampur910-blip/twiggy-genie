// Translate common dietary constraints into the terms enforced by requestUser.
const substitutions: [string, string][] = [
  ["मूंगफली", "peanut"], ["मूँगफली", "peanut"], ["दूध", "milk"], ["अंडा", "egg"], ["अंडे", "egg"],
  ["गेहूं", "wheat"], ["सोया", "soy"], ["शाकाहारी", "vegetarian"], ["वेज", "veg"], ["जैन", "jain"],
  ["চিনাবাদাম", "peanut"], ["দুধ", "milk"], ["ডিম", "egg"], ["গম", "wheat"], ["নিরামিষ", "vegetarian"], ["জৈন", "jain"],
  ["వేరుశెనగ", "peanut"], ["పాలు", "milk"], ["గుడ్డు", "egg"], ["గోధుమ", "wheat"], ["శాకాహార", "vegetarian"], ["జైన్", "jain"],
  ["வேர்க்கடலை", "peanut"], ["பால்", "milk"], ["முட்டை", "egg"], ["கோதுமை", "wheat"], ["சைவ", "vegetarian"], ["ஜெயின்", "jain"],
  ["મગફળી", "peanut"], ["દૂધ", "milk"], ["ઈંડા", "egg"], ["ઘઉં", "wheat"], ["શાકાહારી", "vegetarian"], ["જૈન", "jain"],
  ["ಕಡಲೆಕಾಯಿ", "peanut"], ["ಹಾಲು", "milk"], ["ಮೊಟ್ಟೆ", "egg"], ["ಗೋಧಿ", "wheat"], ["ಸಸ್ಯಾಹಾರ", "vegetarian"], ["ಜೈನ್", "jain"],
  ["നിലക്കടല", "peanut"], ["പാൽ", "milk"], ["മുട്ട", "egg"], ["ഗോതമ്പ്", "wheat"], ["സസ്യാഹാര", "vegetarian"], ["ജെയിൻ", "jain"],
  ["ਮੂੰਗਫਲੀ", "peanut"], ["ਦੁੱਧ", "milk"], ["ਅੰਡਾ", "egg"], ["ਕਣਕ", "wheat"], ["ਸ਼ਾਕਾਹਾਰੀ", "vegetarian"], ["ਜੈਨ", "jain"],
  ["مونگ پھلی", "peanut"], ["دودھ", "milk"], ["انڈا", "egg"], ["گندم", "wheat"], ["سبزی خور", "vegetarian"], ["جین", "jain"],
  ["बिना", "no"], ["बगैर", "no"], ["नहीं", "no"], ["छोड़कर", "no"], ["शिवाय", "no"], ["नको", "no"],
  ["ছাড়া", "no"], ["ছাড়া", "no"], ["లేకుండా", "no"], ["இல்லாமல்", "no"], ["வேண்டாம்", "no"],
  ["વગર", "no"], ["ಇಲ್ಲದೆ", "no"], ["ഇല്ലാതെ", "no"], ["ਬਿਨਾਂ", "no"], ["بغیر", "no"],
];

export function constraintText(input: string) {
  let text = input.toLowerCase();
  for (const [source, target] of substitutions) text = text.split(source).join(" " + target + " ");
  const starts = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x06f0, 0x0660];
  return text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.charCodeAt(0);
    const start = starts.find((value) => code >= value && code < value + 10);
    return start === undefined ? digit : String(code - start);
  }).replace(/\s+/g, " ").trim();
}
