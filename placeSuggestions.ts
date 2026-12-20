export type PlaceSuggestion = {
  id: string;
  name: string;
  category: string;
  detail: string;
  latitude: number;
  longitude: number;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

type GeocodingResult = {
  lat: string;
  lon: string;
};

type PlaceTags = Record<string, string>;

type PhotonFeature = {
  geometry: {
    coordinates: [number, number];
  };
  properties: {
    osm_type: string;
    osm_id: number;
    osm_key: string;
    osm_value: string;
    name?: string;
    street?: string;
    district?: string;
    city?: string;
  };
};

const suggestionCache = new Map<string, PlaceSuggestion[]>();
const cityCoordinatesCache = new Map<string, Coordinates>();
let lastGeocodingRequest = 0;

async function fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function getCategory(tags: PlaceTags): string {
  if (tags.tourism === "museum") return "Müze";
  if (tags.tourism === "gallery") return "Sanat";
  if (tags.tourism === "viewpoint") return "Manzara";
  if (tags.tourism === "zoo") return "Hayvanat bahçesi";
  if (tags.leisure === "park" || tags.leisure === "garden") return "Park";
  if (tags.historic) return "Tarihi yer";
  return "Gezi";
}

export async function fetchCityCoordinates(
  city: string,
  country: string
): Promise<Coordinates> {
  const cacheKey = `${city.trim().toLocaleLowerCase("tr-TR")},${country.trim().toLocaleLowerCase("tr-TR")}`;
  const cached = cityCoordinatesCache.get(cacheKey);
  if (cached) return cached;

  const wait = Math.max(0, 1_000 - (Date.now() - lastGeocodingRequest));
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastGeocodingRequest = Date.now();

  const query = new URLSearchParams({
    q: `${city.trim()}, ${country.trim()}`,
    format: "jsonv2",
    limit: "1",
  });
  const geocodingResponse = await fetchWithTimeout(
    `https://nominatim.openstreetmap.org/search?${query.toString()}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "PocketTrip/1.0",
      },
    }
  );
  if (!geocodingResponse.ok) {
    throw new Error(`OpenStreetMap konum araması başarısız oldu (${geocodingResponse.status}).`);
  }

  const locations = await geocodingResponse.json() as GeocodingResult[];
  const location = locations[0];
  if (!location) {
    throw new Error(`${city}, ${country} için bir konum bulunamadı.`);
  }

  const latitude = Number(location.lat);
  const longitude = Number(location.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("OpenStreetMap geçerli bir konum döndürmedi.");
  }

  const coordinates = { latitude, longitude };
  cityCoordinatesCache.set(cacheKey, coordinates);
  return coordinates;
}

export async function fetchPlaceSuggestions(
  city: string,
  country: string
): Promise<PlaceSuggestion[]> {
  const cacheKey = `${city.trim().toLocaleLowerCase("tr-TR")},${country.trim().toLocaleLowerCase("tr-TR")}`;
  const cached = suggestionCache.get(cacheKey);
  if (cached) return cached;

  const { latitude, longitude } = await fetchCityCoordinates(city, country);
  const placeQuery = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    radius: "10",
    limit: "30",
  });
  [
    "tourism:attraction",
    "tourism:museum",
    "tourism:gallery",
    "tourism:viewpoint",
    "tourism:zoo",
    "historic:castle",
    "historic:monument",
    "historic:archaeological_site",
    "historic:ruins",
    "leisure:park",
    "leisure:garden",
  ].forEach((tag) => placeQuery.append("osm_tag", tag));

  const placesResponse = await fetchWithTimeout(
    `https://photon.komoot.io/reverse?${placeQuery.toString()}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "PocketTrip/1.0 (mobile app)",
      },
    }
  );
  if (!placesResponse.ok) {
    throw new Error(`OpenStreetMap yer önerileri alınamadı (${placesResponse.status}).`);
  }

  const data = await placesResponse.json() as { features: PhotonFeature[] };
  const seenNames = new Set<string>();
  const suggestions: PlaceSuggestion[] = [];

  for (const feature of data.features) {
    const properties = feature.properties;
    const name = properties.name?.trim();
    if (!name) continue;

    const normalizedName = name.toLocaleLowerCase("tr-TR");
    if (seenNames.has(normalizedName)) continue;
    seenNames.add(normalizedName);

    const category = getCategory({ [properties.osm_key]: properties.osm_value });
    const address = properties.district ?? properties.street;
    suggestions.push({
      id: `${properties.osm_type}-${properties.osm_id}`,
      name,
      category,
      detail: address ? `${category} • ${address}` : category,
      latitude: feature.geometry.coordinates[1],
      longitude: feature.geometry.coordinates[0],
    });
  }

  if (suggestions.length === 0) {
    throw new Error(`${city} çevresinde OpenStreetMap'te gezi yeri bulunamadı.`);
  }

  suggestionCache.set(cacheKey, suggestions);
  return suggestions;
}
