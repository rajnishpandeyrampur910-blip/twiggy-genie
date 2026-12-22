import test from "node:test";
import assert from "node:assert/strict";
import { dishMatchKey, groupDishOffers, sortOffers, uniqueRestaurantOffers } from "../src/lib/catalog-browse.ts";

const base = (process.env.CATALOG_BASE_URL ?? process.env.EVAL_BASE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");

async function request(path, { token, body } = {}) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(30000),
  });
  return { status: response.status, data: await response.json() };
}

async function viewer(diet, allergens) {
  const { status, data } = await request("/api/eval/token", { body: { diet, allergens, city: "Bengaluru", budget: 5000 } });
  assert.equal(status, 200);
  return data.token;
}

function offer(id, restaurant, name, price, rating, open = true) {
  return { id, name, price, deliveryEtaMinutes: 30, restaurant: { id: restaurant, rating, isOpen: open } };
}

test("groups variants by dish and counts distinct restaurants", () => {
  const offers = [offer("1", "a", "Dosa (Regular)", 100, 4), offer("2", "a", "Dosa (Combo)", 150, 4),
    offer("3", "b", "dosa", 90, 4.5), offer("4", "c", "Idli", 60, 4)];
  const groups = groupDishOffers(offers);
  assert.equal(dishMatchKey(" Dosa (Regular) "), "dosa");
  assert.equal(groups[0].offerCount, 2);
  assert.equal(groups[0].representative.id, "3");
  assert.equal(uniqueRestaurantOffers(offers.slice(0, 3)).length, 2);
  assert.equal(sortOffers(offers.slice(0, 3), "rating")[0].id, "3");
  assert.equal(sortOffers(offers.slice(0, 3), "price")[0].id, "3");
  assert.equal(sortOffers([...offers, offer("5", "d", "Dosa", 50, 3, false)], "price")[0].id, "5");
});

test("browsing and comparison respect city, pagination and restaurant identity", async () => {
  const { status, data } = await request("/api/catalog/dishes?city=Bengaluru");
  assert.equal(status, 200);
  assert(data.total > data.groups.length);
  assert(data.groups.every((group) => group.representative.restaurant.city === "Bengaluru"));
  const group = data.groups[0];
  const { status: compareStatus, data: comparison } = await request("/api/catalog/dishes/compare?" +
    new URLSearchParams({ city: "Bengaluru", key: group.key, sort: "price" }));
  assert.equal(compareStatus, 200);
  assert.equal(comparison.offers.length, group.offerCount);
  assert.equal(new Set(comparison.offers.map((item) => item.restaurant.id)).size, group.offerCount);
  assert(comparison.offers.every((item) => dishMatchKey(item.name) === group.key && item.restaurant.city === "Bengaluru"));
  assert(comparison.offers.every((item) => item.deliveryEtaMinutes >= item.prepMinutes + 10));
  const next = await request("/api/catalog/dishes?city=Bengaluru&page=2");
  assert.equal(next.status, 200);
  assert(!next.data.groups.some((item) => data.groups.some((first) => first.key === item.key)));
});

test("signed-in diet and allergen rules apply to browsing, comparison and cart", async () => {
  const token = await viewer("veg", ["PeAnUtS"]);
  const forbidden = await request("/api/catalog/dishes?city=Bengaluru&vegType=nonveg", { token });
  assert.equal(forbidden.status, 200);
  assert.equal(forbidden.data.total, 0);
  const { data } = await request("/api/catalog/dishes?city=Bengaluru", { token });
  assert(data.groups.length);
  for (const group of data.groups) {
    assert.equal(group.representative.vegType, "veg");
    assert(!group.representative.allergens.some((a) => /^pean[ua]ts?$/i.test(a)));
  }
  const { data: comparison } = await request("/api/catalog/dishes/compare?" +
    new URLSearchParams({ city: "Bengaluru", key: data.groups[0].key }), { token });
  assert(comparison.offers.every((item) => item.vegType === "veg" && !item.allergens.some((a) => /^pean[ua]ts?$/i.test(a))));
  const open = comparison.offers.find((item) => item.restaurant.isOpen && item.price <= 5000);
  assert(open);
  const cart = await request("/api/cart", { token, body: { dishId: open.id, quantity: 1 } });
  assert.equal(cart.status, 200);
  assert.equal(cart.data.restaurantId, open.restaurant.id);
  const invalid = await request("/api/catalog/dishes?city=Bengaluru", { token: "invalid" });
  assert.equal(invalid.status, 401);
});

test("restaurant diet filters return matching restaurants and reject invalid types", async () => {
  for (const type of ["veg", "egg", "nonveg"]) {
    const { status, data } = await request("/api/catalog/restaurant-matches?type=" + type);
    assert.equal(status, 200);
    assert(data.ids.length > 0);
    assert.equal(new Set(data.ids).size, data.ids.length);
    const menu = await request("/api/catalog/" + data.ids[0]);
    assert.equal(menu.status, 200);
    const dish = menu.data.dishes.find((item) => item.vegType === type);
    assert(dish);
    const matches = await request("/api/catalog/restaurant-matches?" + new URLSearchParams({ type, q: dish.name }));
    assert.equal(matches.status, 200);
    assert(matches.data.ids.includes(data.ids[0]));
  }
  const invalid = await request("/api/catalog/restaurant-matches?type=invalid");
  assert.equal(invalid.status, 400);
});
