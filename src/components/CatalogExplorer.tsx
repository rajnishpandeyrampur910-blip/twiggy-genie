"use client";

import { useEffect, useRef, useState } from "react";
import type { Workspace } from "@/hooks/useWorkspace";
import { useCatalogResource } from "@/hooks/useCatalogResource";
import type { CatalogMenu, CatalogRestaurant } from "@/lib/ui-types";
import { api } from "@/lib/client-api";
import { Icon } from "./Icon";
import { CatalogDishBrowser, type SelectedCatalogDish } from "./CatalogDishBrowser";
import { CatalogFilters } from "./CatalogFilters";

export function CatalogExplorer({ restaurants, workspace, onAuth, catalogSearch = null }: {
  restaurants: CatalogRestaurant[]; workspace: Workspace; onAuth: () => void;
  catalogSearch?: { query: string; scope?: string; revision: number } | null;
}) {
  const [tab, setTab] = useState<"restaurants" | "menu">("restaurants");
  const [chosenCity, setCity] = useState<string | null>(null);
  const city = chosenCity ?? workspace.user?.city ?? "Bengaluru";
  const [vegType, setVegType] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [restaurantQuery, setRestaurantQuery] = useState("");
  const [restaurantMenuQuery, setRestaurantMenuQuery] = useState("");
  const [menuQuery, setMenuQuery] = useState<{ search: typeof catalogSearch; query: string } | null>(null);
  const [limit, setLimit] = useState(5);
  const [selected, setSelected] = useState<CatalogRestaurant | null>(null);
  const [dishSelection, setDishSelection] = useState<{ search: typeof catalogSearch; dish: SelectedCatalogDish } | null>(null);
  const [dismissedSearch, setDismissedSearch] = useState<typeof catalogSearch>(null);
  const [clearedScope, setClearedScope] = useState<typeof catalogSearch>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchScope = catalogSearch !== clearedScope ? catalogSearch?.scope : undefined;
  const pendingSearch = catalogSearch !== null && catalogSearch !== dismissedSearch;
  const activeTab = pendingSearch ? "menu" : tab;
  const activeRestaurant = pendingSearch ? null : selected;
  const selectedDish = dishSelection?.search === catalogSearch ? dishSelection.dish : null;
  const allMenuQuery = menuQuery?.search === catalogSearch ? menuQuery.query : catalogSearch?.query ?? "";
  const search = activeTab === "restaurants" ? restaurantQuery : activeRestaurant ? restaurantMenuQuery : allMenuQuery;
  const [result, setResult] = useState<{ key: string; menu?: CatalogMenu; error?: string } | null>(null);
  const menuKey = JSON.stringify([activeRestaurant?.id, workspace.user?.id, workspace.user?.diet, workspace.user?.allergens]);
  const menu = result?.key === menuKey ? result.menu : null;
  const error = result?.key === menuKey ? result.error : "";
  const restaurantFilters = new URLSearchParams();
  if (vegType) restaurantFilters.set("type", vegType);
  if (restaurantQuery.trim()) restaurantFilters.set("q", restaurantQuery.trim());
  const hasRestaurantFilters = Boolean(vegType || restaurantQuery.trim());
  const restaurantMatches = useCatalogResource<{ ids: string[] }>(
    activeTab === "restaurants" && hasRestaurantFilters ? "/api/catalog/restaurant-matches?" + restaurantFilters : null, ""
  );

  useEffect(() => {
    if (!activeRestaurant || activeTab !== "menu") return;
    let active = true;
    const url = workspace.user ? "/api/restaurants/" + activeRestaurant.id + "/menu" : "/api/catalog/" + activeRestaurant.id;
    api<CatalogMenu>(url).then((data) => { if (active) setResult({ key: menuKey, menu: data }); })
      .catch((e: unknown) => { if (active) setResult({ key: menuKey, error: e instanceof Error ? e.message : "Could not load menu." }); });
    return () => { active = false; };
  }, [activeRestaurant, activeTab, workspace.user, menuKey]);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [catalogSearch]);

  const cities = [...new Set(restaurants.map((r) => r.city))].sort();
  const cuisines = [...new Set(restaurants.filter((r) => city === "All cities" || r.city === city).map((r) => r.cuisine))].sort();
  const matchingIds = new Set(restaurantMatches.data?.ids ?? []);
  const filtered = restaurants.filter((r) => (city === "All cities" || r.city === city) &&
    (!cuisine || r.cuisine === cuisine) && (!hasRestaurantFilters || matchingIds.has(r.id)))
    .sort((a, b) => Number(b.isOpen) - Number(a.isOpen));
  const menuDishes = menu?.dishes.filter((d) => (!vegType || d.vegType === vegType) &&
    d.name.toLowerCase().includes(restaurantMenuQuery.trim().toLowerCase())) ?? [];

  function scrollToTop() { if (scrollRef.current) scrollRef.current.scrollTop = 0; }
  function changeTab(next: "restaurants" | "menu") {
    if (pendingSearch) { setDismissedSearch(catalogSearch); setSelected(null); }
    setDishSelection(null);
    setTab(next);
    scrollToTop();
  }
  function openMenu(r: CatalogRestaurant) {
    setDismissedSearch(catalogSearch); setSelected(r); setRestaurantMenuQuery("");
    setDishSelection(null); setTab("menu"); scrollToTop();
  }
  function openRestaurant(id: string) {
    const restaurant = restaurants.find((r) => r.id === id);
    if (restaurant) openMenu(restaurant);
  }
  function changeFilters(next: { city?: string; vegType?: string; cuisine?: string }) {
    if (next.city !== undefined) {
      setCity(next.city);
      if (cuisine && !restaurants.some((r) => r.cuisine === cuisine && (next.city === "All cities" || r.city === next.city))) setCuisine("");
    }
    if (next.vegType !== undefined) setVegType(next.vegType);
    if (next.cuisine !== undefined) setCuisine(next.cuisine);
    setLimit(5); setDishSelection(null);
    if (next.city !== undefined || next.cuisine !== undefined) setSelected(null);
    scrollToTop();
  }
  function allDishes() {
    setDismissedSearch(catalogSearch); setSelected(null); setDishSelection(null); setTab("menu"); scrollToTop();
  }
  function changeSearch(value: string) {
    if (activeTab === "restaurants") { setRestaurantQuery(value); setLimit(5); }
    else if (activeRestaurant) setRestaurantMenuQuery(value);
    else { setMenuQuery({ search: catalogSearch, query: value }); setDishSelection(null); }
    scrollToTop();
  }

  return <section className="panel catalog-panel" id="catalog" aria-label="Catalog explorer">
    <div className="catalog-scroll" ref={scrollRef}>
      <div className="catalog-pinned">
        <div className="panel-heading">
          <span className="heading-icon peach"><Icon name="book" /></span>
          <div><h2>Catalog Explorer</h2><p>{restaurants.length} seeded restaurants</p></div>
        </div>
        <div className="catalog-toolbar">
          <div className="segmented catalog-tabs">
            <button className={activeTab === "restaurants" ? "active" : ""} aria-pressed={activeTab === "restaurants"} onClick={() => changeTab("restaurants")}>Restaurants</button>
            <button className={activeTab === "menu" ? "active" : ""} aria-pressed={activeTab === "menu"} onClick={() => changeTab("menu")}>Menu</button>
          </div>
          <label className="search-field"><Icon name="search" /><input aria-label="Search dishes or restaurants" maxLength={100}
            placeholder="Search dishes or restaurants" value={search} onChange={(e) => changeSearch(e.target.value)} /></label>
        </div>
      </div>
      <div className="catalog-content">
        <CatalogFilters city={city} cities={cities} vegType={vegType} cuisine={cuisine} cuisines={cuisines}
          onChange={changeFilters} />
        {activeTab === "restaurants" ? <>
          <div className="list-caption"><span>RESTAURANTS</span><span>{restaurantMatches.loading ? "Loading…" : filtered.length + " results"}</span></div>
          {restaurantMatches.error && <p className="inline-error" role="alert">{restaurantMatches.error}</p>}
          <div className="restaurant-list">{filtered.slice(0, limit).map((r, i) =>
            <button className="restaurant-row" key={r.id} onClick={() => openMenu(r)}>
              <span className={"food-tile tile-" + (i % 4)}><Icon name={i % 3 === 1 ? "leaf" : "bowl"} /></span>
              <span className="restaurant-info"><strong>{r.name}</strong><small>{r.cuisine} · {r.city}</small>
                <span className="restaurant-meta"><span className="rating"><Icon name="star" /> {r.rating.toFixed(1)}</span>
                  <span className={r.isOpen ? "open-label" : "closed-label"}>{r.isOpen ? "Open" : "Closed"}</span></span></span>
              <Icon name="chevron" className="row-chevron" />
            </button>)}
            {!filtered.length && !restaurantMatches.loading && !restaurantMatches.error && <p className="empty-text">No restaurants match these filters.</p>}
          </div>
          {limit < filtered.length && <button className="more-button" onClick={() => setLimit(limit + 5)}>Show more <Icon name="down" /></button>}
        </> : !activeRestaurant ? <CatalogDishBrowser key={JSON.stringify([city, vegType, cuisine, catalogSearch?.revision])}
          city={city} vegType={vegType} cuisine={cuisine} query={allMenuQuery} initialQuery={catalogSearch?.query ?? ""}
          searchScope={searchScope} onClearScope={() => setClearedScope(catalogSearch)}
          selected={selectedDish} onSelect={(dish) => { setDishSelection(dish ? { search: catalogSearch, dish } : null); scrollToTop(); }}
          workspace={workspace} onAuth={onAuth} onOpenRestaurant={openRestaurant} onNavigate={scrollToTop} /> : <>
          <div className="catalog-menu-nav">
            <button className="catalog-pill" onClick={allDishes}>← All dishes</button>
            <button className="text-action" onClick={() => changeTab("restaurants")}>Restaurants</button>
          </div>
          <div className="menu-heading"><strong>{activeRestaurant.name}</strong><span>{menu ? menuDishes.length : "…"} dishes</span></div>
          {error && <p className="inline-error" role="alert">{error}</p>}
          {!menu && !error && <p className="empty-text" role="status">Loading menu…</p>}
          {menu && !menuDishes.length && <p className="empty-text">No dishes match these filters.</p>}
          <div className="catalog-dish-list">{menuDishes.map((d) => <article className="catalog-dish-card" key={d.id}>
            <strong>{d.name}</strong><div className="catalog-dish-price">₹{d.price}</div>
            <div className="catalog-tags"><span>{d.vegType === "veg" ? "Veg" : d.vegType === "egg" ? "Egg" : "Non-veg"}</span>
              {d.jainFriendly && <span>Jain-friendly</span>}</div>
            <p className="catalog-dish-meta">{activeRestaurant.name} · ★ {d.rating.toFixed(1)} · {d.prepMinutes} min prep</p>
            {!!d.allergens.length && <p className="catalog-dish-meta">Contains {d.allergens.join(", ")}</p>}
            <button className="catalog-add" disabled={workspace.busy || !activeRestaurant.isOpen}
              aria-label={"Add " + d.name} onClick={() => { if (!workspace.user) onAuth(); else void workspace.addDish(d.id); }}>+ Add</button>
          </article>)}</div>
        </>}
      </div>
    </div>
  </section>;
}
