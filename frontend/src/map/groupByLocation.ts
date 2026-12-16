import type { LocationCandidate } from "@/api/locations";
import type { AlbumSummary } from "../api/albums";

export interface LocationGroup {
  key: string;
  lat: number;
  lng: number;
  albums: AlbumSummary[];
}

// Albums created from the same location search result have exactly the same coordinates,
// so they would sit on top of each other as seperate pins. Grouping them gives one pin
export function groupByLocation(albums: AlbumSummary[]): LocationGroup[] {
  const groups = new Map<string, LocationGroup>();

  for (const album of albums) {
    const key = locationKey(album.lat, album.lang);
    const group = groups.get(key);
    if (group) {
      group.albums.push(album);
    } else {
      groups.set(key, {
        key,
        lat: album.lat,
        lng: album.lang,
        albums: [album],
      });
    }
  }
  return [...groups.values()];
}

export function locationLabel(group: LocationGroup): string {
  const { cityName, regionName, countryName } = group.albums[0];
  return [cityName, regionName, countryName].filter(Boolean).join(", ");
}

export function toLocationCandidate(group: LocationGroup): LocationCandidate {
  const { cityName, regionCode, regionName, countryName, lat, lang } =
    group.albums[0];
  return {
    cityName,
    regionName,
    regionCode,
    countryName,
    lat,
    lang,
    displayName: locationLabel(group),
  };
}

// A pin's key, from its coordinates. Used to group albums and in the map's URL (?pin=).
export function locationKey(lat: number, lng: number): string {
  return `${lat},${lng}`;
}
