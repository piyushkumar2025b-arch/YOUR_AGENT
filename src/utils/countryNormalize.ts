export interface NormalizedCountry {
  name: { common: string; official: string };
  capital?: string[];
  population: number;
  region: string;
  subregion?: string;
  flags: { png: string; svg: string };
  currencies?: Record<string, { name: string; symbol: string }>;
  languages?: Record<string, string>;
}

/**
 * Normalizes both RESTCountries v3.1 and API Countries v2 records into a unified CountryData shape.
 */
export function normalizeCountryRecord(raw: any): NormalizedCountry | null {
  if (!raw || typeof raw !== "object") return null;

  const commonName =
    typeof raw.name === "string"
      ? raw.name
      : raw.name?.common || raw.name?.official || "";
  if (!commonName) return null;

  const officialName =
    typeof raw.name === "string"
      ? raw.officialName || raw.nativeName || raw.name
      : raw.name?.official || commonName;

  const capital = Array.isArray(raw.capital)
    ? raw.capital.filter(Boolean)
    : typeof raw.capital === "string" && raw.capital.trim()
      ? [raw.capital.trim()]
      : [];

  let currencies: Record<string, { name: string; symbol: string }> | undefined;
  if (Array.isArray(raw.currencies)) {
    currencies = {};
    for (const cur of raw.currencies) {
      if (!cur) continue;
      const code = String(cur.code || cur.name || "CUR");
      currencies[code] = {
        name: String(cur.name || code),
        symbol: String(cur.symbol || "")
      };
    }
  } else if (raw.currencies && typeof raw.currencies === "object") {
    currencies = raw.currencies;
  }

  let languages: Record<string, string> | undefined;
  if (Array.isArray(raw.languages)) {
    languages = {};
    for (const lang of raw.languages) {
      if (!lang) continue;
      const key = String(lang.iso639_2 || lang.iso639_1 || lang.name || "lang");
      languages[key] = String(lang.name || lang.nativeName || key);
    }
  } else if (raw.languages && typeof raw.languages === "object") {
    languages = raw.languages;
  }

  return {
    name: { common: commonName, official: officialName },
    capital,
    population: Number(raw.population) || 0,
    region: String(raw.region || "N/A"),
    subregion: raw.subregion ? String(raw.subregion) : undefined,
    flags: {
      png: String(raw.flags?.png || raw.flags?.svg || ""),
      svg: String(raw.flags?.svg || raw.flags?.png || "")
    },
    currencies,
    languages
  };
}

/**
 * Normalizes a list of raw country objects and ranks exact / prefix matches first.
 */
export function normalizeAndRankCountries(rawList: any, query: string): NormalizedCountry[] {
  if (!Array.isArray(rawList)) return [];
  const normalized = rawList
    .map(normalizeCountryRecord)
    .filter((item): item is NormalizedCountry => item !== null);

  const q = query.trim().toLowerCase();
  if (!q) return normalized;

  return normalized.sort((a, b) => {
    const aCommon = a.name.common.toLowerCase();
    const bCommon = b.name.common.toLowerCase();
    const aExact = aCommon === q ? 0 : aCommon.startsWith(q) ? 1 : 2;
    const bExact = bCommon === q ? 0 : bCommon.startsWith(q) ? 1 : 2;
    if (aExact !== bExact) return aExact - bExact;
    return (b.population || 0) - (a.population || 0);
  });
}
