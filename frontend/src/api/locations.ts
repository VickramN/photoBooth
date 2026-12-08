import { apiFetch } from "./client";

export interface LocationCandidate {
  displayName: string;
  cityName: string;
  regionName: string | null;
  regionCode: string | null;
  countryName: string;
  lat: number;
  lang: number;
}

export interface LocationQuery {
  city: string;
  region: string;
  country: string;
}

export function searchLocations({
  city,
  region,
  country,
}: LocationQuery): Promise<LocationCandidate[]> {
  const params = new URLSearchParams({
    city: city.trim(),
    country: country.trim(),
  });
  if (region.trim()) {
    params.set("region", region.trim());
  }

  return apiFetch<LocationCandidate[]>(`/locations/search?${params}`);
}
