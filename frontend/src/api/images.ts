import { apiUpload } from "./client";

export interface ImageResponse {
  id: string;
  albumId: string;
  url: string;
}

export function uploadImage(
  albumId: string,
  file: File,
): Promise<ImageResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<ImageResponse>(`/albums/${albumId}/images`, formData);
}
