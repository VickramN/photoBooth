import { describe, expect, it } from "vitest";
import type { AlbumSummary } from "../api/albums";
import {
  groupByLocation,
  locationLabel,
  toLocationCandidate,
} from "./groupByLocation";

function album(id: string, lat: number, lang: number): AlbumSummary {
  return {
    id,
    albumName: id,
    cityName: "City",
    regionName: null,
    regionCode: null,
    countryName: "Country",
    lat,
    lang,
    tripStartDate: null,
    tripEndDate: null,
    createdAt: "2026-01-01T00:00:00Z",
    imageCount: 0,
    coverUrl: null,
  };
}

describe("groupByLocation", () => {
  it("returns no groups for no albums", () => {
    expect(groupByLocation([])).toEqual([]);
  });

  it("puts albums with identical coordinates in one group", () => {
    const groups = groupByLocation([
      album("paris-1", 48.8534951, 2.3483915),
      album("paris-2", 48.8534951, 2.3483915),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].albums.map((a) => a.id)).toEqual(["paris-1", "paris-2"]);
    expect(groups[0]).toMatchObject({ lat: 48.8534951, lng: 2.3483915 });
  });

  it("Keep albums at different coordinates apart, even when very close", () => {
    const groups = groupByLocation([
      album("a", 48.8534951, 2.3483915),
      album("b", 48.8534952, 2.3483915),
    ]);

    expect(groups).toHaveLength(2);
  });

  it("keeps the order the albums arrived in", () => {
    const groups = groupByLocation([
      album("rome", 41.89, 12.48),
      album("paris-1", 48.85, 2.35),
      album("paris-2", 48.85, 2.35),
    ]);

    expect(groups.map((g) => g.albums[0].id)).toEqual(["rome", "paris-1"]);
  });
});

describe("locationLabel", () => {
  it("joins city, region and country", () => {
    const paris = {
      ...album("paris", 48.85, 2.35),
      cityName: "Paris",
      regionName: "Île-de-France",
      countryName: "France",
    };
    const group = { key: "k", lat: 48.85, lng: 2.35, albums: [paris] };

    expect(locationLabel(group)).toBe("Paris, Île-de-France, France");
  });

  it("skips a missing region", () => {
    // The helper's album has no region: "City", null, "Country".
    const group = { key: "k", lat: 0, lng: 0, albums: [album("a", 0, 0)] };

    expect(locationLabel(group)).toBe("City, Country");
  });
});
describe("toLocationCandidate", () => {
  it("copies every location field from the pin's album", () => {
    const paris = {
      ...album("paris", 48.85, 2.35),
      cityName: "Paris",
      regionName: "Île-de-France",
      regionCode: "IDF",
      countryName: "France",
    };
    const group = { key: "k", lat: 48.85, lng: 2.35, albums: [paris] };

    expect(toLocationCandidate(group)).toEqual({
      cityName: "Paris",
      regionName: "Île-de-France",
      regionCode: "IDF",
      countryName: "France",
      lat: 48.85,
      lang: 2.35,
      displayName: "Paris, Île-de-France, France",
    });
  });
});
