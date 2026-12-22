const imageRules: [RegExp, string][] = [
  [/gulab\s*jam|jamun/i, "gulab-jamun"], [/rasmalai|ras malai/i, "rasmalai"], [/jalebi/i, "jalebi"],
  [/chikki/i, "chikki"], [/custard/i, "custard"], [/brownie/i, "brownie"],
  [/\b(?:veg(?:etarian|etable)?|paneer)\b.*?(?:biryani|biriyani|pulao|pulav)/i, "veg-biryani"],
  [/biryani|biriyani|pulao|pulav/i, "biryani"],
  [/dosa|dosai/i, "dosa"], [/idli|idly|vada sambar|medu vada/i, "idli"], [/upma/i, "upma"],
  [/thali/i, "thali"], [/paratha|parotta/i, "paratha"], [/naan|roti|chapati|kulcha/i, "naan"],
  [/paneer.*tikka/i, "paneer-tikka"],
  [/paneer.*(?:butter|kadai|masala|curry)|butter paneer|chilli paneer|chili paneer/i, "paneer"],
  [/dal\b|daal|dhal/i, "dal"], [/chole|chana|chickpea/i, "chana"], [/rajma/i, "rajma"],
  [/pani\s*puri|paani\s*puri|golgappa/i, "pani-puri"], [/dabeli/i, "dabeli"], [/chaat|bhel/i, "chaat"],
  [/samosa/i, "samosa"], [/momo|dumpling/i, "momos"], [/noodles|chow mein/i, "noodles"],
  [/fried rice/i, "fried-rice"], [/manchurian/i, "manchurian"], [/pav bhaji|vada pav|bhaji pav/i, "pav-bhaji"],
  [/butter chicken|chicken curry|chettinad chicken/i, "butter-chicken"],
  [/kathi roll/i, "kathi"], [/tikka|kebab|kabab|grilled chicken/i, "tikka"], [/mutton|rogan josh|lamb/i, "mutton"],
  [/\bchicken\b/i, "butter-chicken"],
  [/prawn|shrimp|crab/i, "prawn"], [/fish/i, "fish"], [/khichdi|khichadi/i, "khichdi"],
  [/salad|quinoa/i, "salad"], [/pizza/i, "pizza"], [/burger|slider/i, "burger"], [/pasta|spaghetti|lasagn/i, "pasta"],
  [/chai|\btea\b/i, "chai"], [/coffee|espresso|latte|cappuccino/i, "coffee"], [/lassi|shake|smoothie/i, "lassi"],
  [/paneer/i, "paneer"], [/rice/i, "fried-rice"], [/sweet|dessert/i, "gulab-jamun"],
];

const cuisineImages: [RegExp, string][] = [
  [/south indian|udupi|tamil/i, "dosa"], [/punjabi|north indian|mughlai/i, "paneer"],
  [/bengali|seafood/i, "fish"], [/hyderabadi|biryani/i, "biryani"],
  [/chinese|indo.chinese/i, "noodles"], [/italian|pizzeria/i, "pizza"],
  [/american|burger/i, "burger"], [/street food|chaat/i, "chaat"],
];

export const DEFAULT_DISH_IMAGE = "/food/thali.webp";

export function getDishImageUrl(dishName: string, cuisine?: string, category?: string): string {
  const match = imageRules.find(([pattern]) => pattern.test(dishName)) ??
    imageRules.find(([pattern]) => pattern.test(category ?? "")) ??
    cuisineImages.find(([pattern]) => pattern.test(cuisine ?? ""));
  return match ? `/food/${match[1]}.webp` : DEFAULT_DISH_IMAGE;
}
