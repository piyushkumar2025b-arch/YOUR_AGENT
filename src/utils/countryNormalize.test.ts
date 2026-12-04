import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCountryRecord, normalizeAndRankCountries } from "./countryNormalize.ts";

test("normalizeCountryRecord converts apicountries v2 object to canonical v3 shape", () => {
  const raw = {
    name: "Japan",
    nativeName: "日本",
    capital: "Tokyo",
    population: 125836021,
    region: "Asia",
    subregion: "Eastern Asia",
    flags: { png: "https://flagcdn.com/w320/jp.png", svg: "https://flagcdn.com/jp.svg" },
    currencies: [{ code: "JPY", name: "Japanese yen", symbol: "¥" }],
    languages: [{ name: "Japanese", iso639_1: "ja", iso639_2: "jpn" }]
  };

  const normalized = normalizeCountryRecord(raw);
  assert.ok(normalized);
  assert.equal(normalized.name.common, "Japan");
  assert.deepEqual(normalized.capital, ["Tokyo"]);
  assert.equal(normalized.currencies?.JPY?.name, "Japanese yen");
  assert.equal(normalized.languages?.jpn, "Japanese");
});

test("normalizeCountryRecord preserves RESTCountries v3.1 shape", () => {
  const raw = {
    name: { common: "France", official: "French Republic" },
    capital: ["Paris"],
    population: 67391582,
    region: "Europe",
    flags: { png: "https://flagcdn.com/w320/fr.png", svg: "https://flagcdn.com/fr.svg" },
    currencies: { EUR: { name: "Euro", symbol: "€" } },
    languages: { fra: "French" }
  };

  const normalized = normalizeCountryRecord(raw);
  assert.ok(normalized);
  assert.equal(normalized.name.official, "French Republic");
  assert.deepEqual(normalized.capital, ["Paris"]);
  assert.equal(normalized.currencies?.EUR?.symbol, "€");
});

test("normalizeAndRankCountries prioritizes exact match before partial matches", () => {
  const list = [
    { name: "British Indian Ocean Territory", population: 3000, region: "Africa", flags: { png: "a.png" } },
    { name: "India", population: 1380004385, region: "Asia", capital: "New Delhi", flags: { png: "in.png" } }
  ];

  const ranked = normalizeAndRankCountries(list, "India");
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].name.common, "India");
});
