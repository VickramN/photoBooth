import { apiFetch } from "./client";

export interface AlbumSummary {
  id: string;
  albumName: string;
  cityName: string;
  regionName: string | null;
  regionCode: string | null;
  countryName: string;
  lat: number;
  lang: number;
  imageCount: number;
  coverUrl: string | null;
}

export function getAlbumSummaries(): Promise<AlbumSummary[]> {
  return apiFetch<AlbumSummary[]>("/albums/summary");
}
