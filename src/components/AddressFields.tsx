"use client";

import { useState, type FormEvent } from "react";
import { deliveryCities } from "@/lib/profile-types";

export type AddressFieldsValue = { street: string; area: string; city: string };
export function AddressFields({ initialCity, initial, onSave, saving, includeName = false }: {
  initialCity: string; initial?: AddressFieldsValue; onSave: (value: AddressFieldsValue, name: string) => void;
  saving: boolean; includeName?: boolean;
}) {
  const [name, setName] = useState("");
  const [street, setStreet] = useState(initial?.street ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [city, setCity] = useState(initialCity);
  function submit(e: FormEvent) {
    e.preventDefault();
    onSave({ street: street.trim(), area: area.trim(), city }, name.trim());
  }
  return <form className="form-stack" onSubmit={submit}>
    {includeName && <label>Full name<input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}
    <label>Flat / Street<input required maxLength={300} autoComplete="address-line1" value={street} onChange={(e) => setStreet(e.target.value)} /></label>
    <label>Area<input required maxLength={120} autoComplete="address-line2" value={area} onChange={(e) => setArea(e.target.value)} /></label>
    <label>City<select value={city} onChange={(e) => setCity(e.target.value)}>
      {[...new Set([...deliveryCities, initialCity])].map((c) => <option key={c}>{c}</option>)}
    </select></label>
    <button className="button button-primary full" disabled={saving}>{includeName ? "Save profile and address" : "Save address"}</button>
  </form>;
}
