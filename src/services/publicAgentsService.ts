/**
 * Resilient Public Agents Service - Backend-Proxied Architecture
 * All external requests route through server.ts with bounded caching,
 * circuit breakers, and automatic fallbacks.
 */

// --- 1. Live Crypto Currency Tracker ---
export interface CryptoCoin {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number;
  changePercent24Hr: number;
  marketCapUsd?: number;
  volumeUsd24Hr?: number;
}

export async function fetchLiveCryptoPrices(): Promise<CryptoCoin[]> {
  const res = await fetch("/api/crypto/market-prices");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Crypto market endpoint returned HTTP ${res.status}`);
  }
  if (data?.isFallback || !Array.isArray(data?.coins) || data.coins.length === 0) {
    throw new Error(data?.error || data?.source || "Live cryptocurrency pricing is currently unavailable.");
  }
  return data.coins;
}

// --- 2. Live Weather & Geo Climate ---
export interface WeatherData {
  city: string;
  temperature: number;
  windspeed: number;
  weathercode: number;
  condition: string;
  humidity?: number;
  latitude: number;
  longitude: number;
  dailyForecast?: { date: string; tempMax: number; tempMin: number; code: number }[];
}

export async function fetchLiveWeatherByCity(cityName: string = "San Francisco"): Promise<WeatherData> {
  const directRes = await fetch(`/api/weather?city=${encodeURIComponent(cityName)}`);
  if (directRes.ok) {
    const wData = await directRes.json();
    const curr = wData.current_weather || wData;
    if (curr?.temperature !== undefined) {
      const daily = wData.daily;
      const forecastList = daily?.time?.map((t: string, idx: number) => ({
        date: t,
        tempMax: daily.temperature_2m_max?.[idx],
        tempMin: daily.temperature_2m_min?.[idx],
        code: daily.weathercode?.[idx] ?? 1
      })) || [];

      return {
        city: wData.city || cityName,
        temperature: curr.temperature,
        windspeed: curr.windspeed ?? 0,
        weathercode: curr.weathercode ?? 0,
        condition: decodeWeatherCode(curr.weathercode ?? 0),
        latitude: wData.latitude ?? 0,
        longitude: wData.longitude ?? 0,
        dailyForecast: forecastList
      };
    }
  }

  const geoRes = await fetch(`/api/weather/geocode?name=${encodeURIComponent(cityName)}`);
  if (geoRes.ok) {
    const geoData = await geoRes.json();
    const match = geoData?.results?.[0] || (Array.isArray(geoData) ? geoData[0] : null);
    if (match) {
      const lat = parseFloat(match.latitude || match.lat);
      const lon = parseFloat(match.longitude || match.lon);

      const weatherRes = await fetch(`/api/weather/${lat}/${lon}`);
      if (weatherRes.ok) {
        const wData = await weatherRes.json();
        const curr = wData.current_weather || wData;
        const daily = wData.daily;

        const forecastList = daily?.time?.map((t: string, idx: number) => ({
          date: t,
          tempMax: daily.temperature_2m_max?.[idx],
          tempMin: daily.temperature_2m_min?.[idx],
          code: daily.weathercode?.[idx] ?? 1
        })) || [];

        return {
          city: match.name || cityName,
          temperature: curr.temperature,
          windspeed: curr.windspeed ?? 0,
          weathercode: curr.weathercode ?? 0,
          condition: decodeWeatherCode(curr.weathercode ?? 0),
          latitude: lat,
          longitude: lon,
          dailyForecast: forecastList
        };
      }
    }
  }

  throw new Error(`Unable to load live weather forecast for "${cityName}".`);
}

function decodeWeatherCode(code: number): string {
  if (code === 0) return "Clear Sky ☀️";
  if (code >= 1 && code <= 3) return "Partly Cloudy ⛅";
  if (code >= 45 && code <= 48) return "Foggy 🌫️";
  if (code >= 51 && code <= 67) return "Rainy 🌧️";
  if (code >= 71 && code <= 77) return "Snowy ❄️";
  if (code >= 95) return "Thunderstorm 🌩️";
  return "Sunny & Mild 🌤️";
}

// --- 3. Tech News & Dev Digest ---
export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  author: string;
  score: number;
  commentsCount: number;
  publishedAt: string;
  source: "HackerNews" | "Dev.to" | "Reddit";
}

export async function fetchLiveDevNews(): Promise<NewsArticle[]> {
  const res = await fetch("/api/news/hackernews");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `HackerNews service unavailable (HTTP ${res.status})`);
  }
  if (!Array.isArray(data.articles) || data.articles.length === 0) {
    throw new Error("No live tech news articles returned.");
  }
  return data.articles;
}

// --- 4. Global Country & Currency Exchange ---
export interface CountryDetail {
  name: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  flagUrl: string;
  currencies: string[];
  languages: string[];
}

export async function fetchCountryDetails(countryName: string = "Japan"): Promise<CountryDetail> {
  const res = await fetch(`/api/countries/search?q=${encodeURIComponent(countryName)}`);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || `No country data found for "${countryName}".`);
  }
  const c = Array.isArray(data) ? data[0] : null;
  if (!c) {
    throw new Error(`No country matched "${countryName}".`);
  }
  const currenciesObj = c.currencies ? Object.keys(c.currencies) : [];
  const languagesObj = c.languages ? Object.values(c.languages) : [];

  return {
    name: c.name?.common || countryName,
    capital: c.capital?.[0] || "N/A",
    region: c.region || "N/A",
    subregion: c.subregion || "N/A",
    population: c.population || 0,
    flagUrl: c.flags?.png || c.flags?.svg || "",
    currencies: currenciesObj as string[],
    languages: languagesObj as string[]
  };
}

// --- 5. NASA Astronomy & Space Agent ---
export interface AstronomyPhoto {
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  date: string;
  mediaType: string;
}

export async function fetchNASAAstronomyPhoto(): Promise<AstronomyPhoto> {
  const res = await fetch("/api/space/apod");
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.url) {
    throw new Error(data?.error || `NASA APOD service unavailable (HTTP ${res.status})`);
  }
  return {
    title: data.title || "NASA Astronomy Picture",
    explanation: data.explanation || "",
    url: data.url,
    hdurl: data.hdurl || data.url,
    date: data.date || "",
    mediaType: data.media_type || "image"
  };
}
