import test from "node:test";
import assert from "node:assert/strict";
import { contextualScore, getMealContext, mealPeriod } from "../src/lib/meal-context.ts";

test("meal periods follow Indian local time", () => {
  const at = (time) => mealPeriod(new Date("2026-01-01T" + time + "Z"));
  assert.equal(at("01:30:00"), "breakfast");
  assert.equal(at("05:30:00"), "lunch");
  assert.equal(at("10:30:00"), "evening snacks");
  assert.equal(at("14:30:00"), "dinner");
  assert.equal(at("18:30:00"), "late-night");
});

test("weather and mood adjust ranking without sending precise locations", async () => {
  const originalFetch = globalThis.fetch;
  const originalSetting = process.env.WEATHER_ENABLED;
  delete process.env.WEATHER_ENABLED;
  let url;
  try {
    globalThis.fetch = async (input) => {
      url = new URL(input);
      return Response.json({ current: { temperature_2m: 18, weather_code: 61 } });
    };
    const context = await getMealContext("Bengaluru", "something comforting");
    assert.equal(context.weather, "rainy");
    assert.equal(context.mood, "comfort");
    assert.equal(url.hostname, "api.open-meteo.com");
    assert.equal(url.searchParams.get("latitude"), "12.9716");
    assert(contextualScore("Dal soup", context) > contextualScore("Fruit salad", context));
    globalThis.fetch = async () => { throw new Error("Cached result should be used"); };
    assert.equal((await getMealContext("Bengaluru")).weather, "rainy");
    assert.equal((await getMealContext("Mumbai")).weather, "unknown");
    const hot = { period: "late-night", weather: "hot", mood: "light" };
    assert(contextualScore("Fruit salad", hot) > contextualScore("Spicy curry", hot));
    process.env.WEATHER_ENABLED = "false";
    assert.equal((await getMealContext("Bengaluru")).weather, "unknown");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalSetting === undefined) delete process.env.WEATHER_ENABLED;
    else process.env.WEATHER_ENABLED = originalSetting;
  }
});
