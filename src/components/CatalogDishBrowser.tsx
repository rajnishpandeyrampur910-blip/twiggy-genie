"use client";

import { useState } from "react";
import { useCatalogResource } from "@/hooks/useCatalogResource";
import type { Workspace } from "@/hooks/useWorkspace";
import type { CatalogDishGroup, CatalogDishOffer, CatalogDishPage, CatalogOfferList, OfferSort } from "@/lib/catalog-browse";
import { Icon } from "./Icon";
import { WishlistButton } from "./WishlistButton";
import { DishDietBadge, DishRating } from "./DishBadges";
import { FoodPhoto } from "./FoodPhoto";

function tags(dish: CatalogDishOffer) {
  return [...(dish.jainFriendly ? ["Jain-friendly"] : []),
    dish.spiceLevel >= 3 ? "Spicy" : dish.spiceLevel === 2 ? "Medium spice" : "Mild"];
}

function DishGroupCard({ group, onChoose, workspace }: {
  group: CatalogDishGroup; onChoose: () => void; workspace: Workspace;
}) {
  const dish = group.representative;
  return <article className="catalog-dish-card dish-card">
    <FoodPhoto name={dish.name} cuisine={dish.restaurant.cuisine} />
    <button className="catalog-dish-title" onClick={onChoose}>{group.name}</button>
    <div className="catalog-dish-price">From ₹{dish.price}</div>
    <div className="dish-badge-row"><DishDietBadge type={dish.vegType} /><DishRating rating={dish.rating} /></div>
    <div className="catalog-tags">{tags(dish).map((tag) => <span key={tag}>{tag}</span>)}<span>{dish.restaurant.cuisine}</span></div>
    <p className="catalog-dish-meta">{dish.name !== group.name && <>{dish.name} · </>}
      {dish.restaurant.name} · {dish.restaurant.rating.toFixed(1)} ★ restaurant · {dish.prepMinutes} min prep
      {!dish.restaurant.isOpen && " · Closed"}</p>
    <div className="catalog-offer-actions">
      <button className="catalog-choose" onClick={onChoose}>
        Choose restaurant · {group.offerCount} {group.offerCount === 1 ? "match" : "matches"} <Icon name="chevron" />
      </button>
      <button className="catalog-add" disabled={workspace.busy || !dish.restaurant.isOpen}
        aria-label={`Add ${dish.name} from ${dish.restaurant.name}`}
        onClick={() => void workspace.addDish(dish.id)}>+ Add</button>
    </div>
  </article>;
}

function DishComparison({ name, offers, loading, error, sort, onSort, onBack, workspace, onOpenRestaurant }: {
  name: string; offers?: CatalogDishOffer[]; loading: boolean; error?: string; sort: OfferSort;
  onSort: (sort: OfferSort) => void; onBack: () => void; workspace: Workspace;
  onOpenRestaurant: (id: string) => void;
}) {
  return <>
    <button className="catalog-pill" onClick={onBack}>← All dishes</button>
    <div className="menu-heading"><strong>{name}</strong><span>{offers?.length ?? "…"} restaurants</span></div>
    <div className="catalog-filter"><label htmlFor="offer-sort">Sort by</label>
      <select id="offer-sort" value={sort} onChange={(event) => onSort(event.target.value as OfferSort)}>
        <option value="rating">Rating</option><option value="price">Price</option><option value="eta">Delivery time</option>
      </select></div>
    <p className="catalog-hint">Matching variants are shown at each restaurant’s lowest price.</p>
    {loading && <p className="empty-text" role="status">Loading restaurants…</p>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    {offers && !offers.length && <p className="empty-text">No matching restaurants in this city.</p>}
    <div className="catalog-dish-list">{offers?.map((offer) => <article className="catalog-dish-card dish-card" key={offer.id}>
      <FoodPhoto name={offer.name} cuisine={offer.restaurant.cuisine} />
      <strong>{offer.restaurant.name}</strong>
      <div className="dish-badge-row"><DishDietBadge type={offer.vegType} /><DishRating rating={offer.restaurant.rating} label="Restaurant rating" /></div>
      <p className="catalog-dish-meta">{offer.restaurant.city} · {offer.deliveryEtaMinutes} min</p>
      <p className="catalog-dish-meta">{offer.name} · ₹{offer.price}{!offer.restaurant.isOpen && " · Closed"}</p>
      <div className="catalog-offer-actions">
        <button className="catalog-choose" disabled={workspace.busy || !offer.restaurant.isOpen}
          onClick={() => void workspace.addDish(offer.id)}>Add to cart</button>
        <button className="text-action" onClick={() => onOpenRestaurant(offer.restaurant.id)}>Full menu</button>
        <WishlistButton dishId={offer.id} workspace={workspace} />
      </div>
    </article>)}</div>
  </>;
}

export type SelectedCatalogDish = { key: string; name: string };

export function CatalogDishBrowser({ city, vegType, cuisine, workspace, onOpenRestaurant,
  query, initialQuery = "", searchScope, onClearScope, selected, onSelect, onNavigate }: {
  city: string; vegType: string; cuisine: string;
  workspace: Workspace; onOpenRestaurant: (id: string) => void; initialQuery?: string;
  query: string; selected: SelectedCatalogDish | null; onSelect: (dish: SelectedCatalogDish | null) => void;
  onNavigate: () => void;
  searchScope?: string; onClearScope?: () => void;
}) {
  const [pageState, setPageState] = useState({ query, page: 1 });
  const page = pageState.query === query ? pageState.page : 1;
  const setPage = (next: number) => { setPageState({ query, page: next }); onNavigate(); };
  const [sort, setSort] = useState<OfferSort>("rating");
  const scope = JSON.stringify([workspace.user?.id, workspace.user?.diet, workspace.user?.allergens,
    workspace.user?.lat, workspace.user?.lng]);
  const base = new URLSearchParams();
  if (city !== "All cities") base.set("city", city);
  if (vegType) base.set("vegType", vegType);
  const browse = new URLSearchParams(base);
  if (query.trim()) browse.set("q", query.trim());
  if (searchScope && query.trim() && query.trim() === initialQuery) browse.set("fallback", "1");
  if (cuisine) browse.set("cuisine", cuisine);
  browse.set("page", String(page));
  const compare = new URLSearchParams(base);
  if (selected) compare.set("key", selected.key);
  compare.set("sort", sort);
  const list = useCatalogResource<CatalogDishPage>(selected ? null : "/api/catalog/dishes?" + browse, scope, searchScope);
  const matches = useCatalogResource<CatalogOfferList>(selected ? "/api/catalog/dishes/compare?" + compare : null, scope, searchScope);
  const voiceFilter = searchScope && onClearScope && <button className="catalog-pill" onClick={onClearScope}>
    Search preferences applied · Clear
  </button>;
  if (selected) return <>{voiceFilter}<DishComparison name={selected.name} offers={matches.data?.offers} loading={matches.loading}
    error={matches.error} sort={sort} onSort={setSort} onBack={() => { onSelect(null); onNavigate(); }}
    workspace={workspace} onOpenRestaurant={onOpenRestaurant} /></>;
  return <>
    {voiceFilter}
    <div className="list-caption"><span>DISHES</span><span>{list.data ? list.data.total + " matches" : ""}</span></div>
    {list.loading && <p className="empty-text" role="status">Loading dishes…</p>}
    {list.error && <p className="inline-error" role="alert">{list.error}</p>}
    {list.data?.broadened && <p className="catalog-hint" role="status">
      No exact matches {city === "All cities" ? "in the catalog" : "in " + city}. Here are some close options that fit your preferences.
    </p>}
    {list.data && !list.data.groups.length && <p className="empty-text">No dishes match these filters.</p>}
    <div className="catalog-dish-list">{list.data?.groups.map((group) =>
      <DishGroupCard key={group.key} group={group} workspace={workspace}
        onChoose={() => { setSort("rating"); onSelect(group); }} />)}</div>
    {list.data && (page > 1 || page * list.data.pageSize < list.data.total) && <div className="catalog-pagination">
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page}</span>
      <button disabled={page * list.data.pageSize >= list.data.total} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </>;
}
