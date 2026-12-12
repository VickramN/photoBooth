import { describe, expect, it } from "vitest";
import type { AlbumSummary } from "../api/albums";
import { groupByLocation } from "./groupByLocation";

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
