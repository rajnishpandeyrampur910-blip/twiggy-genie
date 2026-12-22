import "server-only";
import { z } from "zod";
import { cityCoordinates } from "./geo";

export type MealPeriod = "breakfast" | "lunch" | "evening snacks" | "dinner" | "late-night";
export type MealContext = { period: MealPeriod; weather: "rainy" | "cool" | "hot" | "mild" | "unknown"; mood: "comfort" | "light" | "spicy" | "any" };
const weatherSchema = z.object({ current: z.object({ temperature_2m: z.number(), weather_code: z.number() }) });
const cache = new Map<string, { at: number; weather: MealContext["weather"] }>();

export function mealPeriod(date = new Date()): MealPeriod {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(date));
  return hour >= 6 && hour < 11 ? "breakfast" : hour < 16 && hour >= 11 ? "lunch" :
    hour >= 16 && hour < 19 ? "evening snacks" : hour >= 19 && hour < 23 ? "dinner" : "late-night";
}

async function cityWeather(city: string): Promise<MealContext["weather"]> {
  const coords = Object.hasOwn(cityCoordinates, city) ? cityCoordinates[city] : undefined;
  if (!coords || process.env.WEATHER_ENABLED === "false") return "unknown";
  const previous = cache.get(city);
  if (previous && Date.now() - previous.at < 15 * 60 * 1000) return previous.weather;
  try {
    // Only city-center coordinates are shared with the weather provider.
    const params = new URLSearchParams({ ...Object.fromEntries(Object.entries(coords).map(([k, v]) => [k === "lat" ? "latitude" : "longitude", String(v)])),
      current: "temperature_2m,weather_code", timezone: "Asia/Kolkata" });
    const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal: AbortSignal.timeout(1400), cache: "no-store" });
    if (!response.ok) return "unknown";
    const { current } = weatherSchema.parse(await response.json());
    const weather = current.weather_code >= 51 ? "rainy" : current.temperature_2m >= 30 ? "hot" :
      current.temperature_2m <= 20 ? "cool" : "mild";
    cache.set(city, { at: Date.now(), weather });
    return weather;
  } catch { return "unknown"; }
}

export async function getMealContext(city: string, text = ""): Promise<MealContext> {
  const mood = /\b(comfort(?:ing|able)?|cozy|cosy|warm|warming)\b/i.test(text) ? "comfort" :
    /\b(light|refreshing|fresh|cooling)\b/i.test(text) ? "light" : /\b(spicy|hot spice)\b/i.test(text) ? "spicy" : "any";
  return { period: mealPeriod(), weather: await cityWeather(city), mood };
}

export function contextualScore(name: string, context: MealContext) {
  const text = name.toLowerCase();
  const periods: Record<MealPeriod, RegExp> = {
    breakfast: /dosa|idli|upma|poha|paratha|toast|uttapam/,
    lunch: /thali|rice|biryani|roti|dal|curry|meals/,
    "evening snacks": /chaat|samosa|pakora|sandwich|tikka|snack/,
    dinner: /thali|rice|biryani|roti|dal|curry|khichdi/,
    "late-night": /khichdi|idli|sandwich|soup|rice|dosa/,
  };
  const warm = /soup|khichdi|dal|curry|rasam|hot|stew/.test(text);
  const light = /salad|curd|raita|chaas|fruit|lime|buttermilk|idli/.test(text);
  return (periods[context.period].test(text) ? 4 : 0) +
    ((context.mood === "comfort" || context.weather === "rainy" || context.weather === "cool") && warm ? 5 : 0) +
    ((context.mood === "light" || context.weather === "hot") && light ? 5 : 0) +
    (context.mood === "spicy" && /spicy|masala|pepper|chilli/.test(text) ? 4 : 0);
}
