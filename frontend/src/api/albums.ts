import { apiFetch } from "./client";
import type { ImageResponse } from "./images";

export interface AlbumSummary {
  id: string;
  albumName: string;
  cityName: string;
  regionName: string | null;
  regionCode: string | null;
  countryName: string;
  lat: number;
  lang: number;
  tripStartDate: string | null;
  tripEndDate: string | null;
  createdAt: string;
  imageCount: number;
  coverUrl: string | null;
}

export function getAlbumSummaries(): Promise<AlbumSummary[]> {
  return apiFetch<AlbumSummary[]>("/albums/summary");
}

export interface CreateAlbumRequest {
  albumName: string;
  cityName: string;
  regionName: string | null;
  regionCode: string | null;
  countryName: string;
  lat: number;
  lang: number;
  tripStartDate: string | null;
  tripEndDate: string | null;
}

export interface AlbumResponse {
  id: string;
  albumName: string;
  cityName: string;
  regionName: string | null;
  regionCode: string | null;
  countryName: string;
  lat: number;
  lang: number;
  tripStartDate: string | null;
  tripEndDate: string | null;
  createdAt: string;
  images: ImageResponse[];
}

export function createAlbum(
  request: CreateAlbumRequest,
): Promise<AlbumResponse> {
  return apiFetch<AlbumResponse>("/albums", { method: "POST", body: request });
}

export function getAlbum(id: string): Promise<AlbumResponse> {
  return apiFetch<AlbumResponse>(`/albums/${encodeURIComponent(id)}`);
}

export function deleteAlbum(id: string): Promise<void> {
  return apiFetch<void>(`/albums/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
