import { Icon } from "./Icon";

export function CatalogFilters({ city, cities, vegType, cuisine, cuisines, onChange }: {
  city: string; cities: string[]; vegType: string; cuisine: string; cuisines: string[];
  onChange: (filters: { city?: string; vegType?: string; cuisine?: string }) => void;
}) {
  return <div className="catalog-filters">
    <div className="catalog-filter">
      <label htmlFor="catalog-city"><Icon name="pin" /> City</label>
      <select id="catalog-city" value={city} onChange={(event) => onChange({ city: event.target.value })}>
        <option>All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}
      </select>
    </div>
    <div className="catalog-filter">
      <label htmlFor="dish-type">Diet type</label>
      <select id="dish-type" value={vegType} onChange={(event) => onChange({ vegType: event.target.value })}>
        <option value="">All types</option><option value="veg">Veg</option><option value="egg">Egg</option><option value="nonveg">Non-veg</option>
      </select>
    </div>
    <div className="catalog-filter">
      <label htmlFor="dish-cuisine">Cuisine</label>
      <select id="dish-cuisine" value={cuisine} onChange={(event) => onChange({ cuisine: event.target.value })}>
        <option value="">All cuisines</option>{cuisines.map((c) => <option key={c}>{c}</option>)}
      </select>
    </div>
  </div>;
}
