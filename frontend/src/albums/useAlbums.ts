import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAlbum,
  getAlbum,
  deleteAlbum,
  getAlbumSummaries,
  type CreateAlbumRequest,
} from "../api/albums";

export const ALBUM_SUMMARIES_QUERY_KEY = ["albums", "summary"] as const;
export const ALBUMS_QUERY_KEY = ["albums"] as const;

export function albumQueryKey(id: string) {
  return ["albums", "detail", id] as const;
}

export function useAlbum(id: string) {
  return useQuery({
    queryKey: albumQueryKey(id),
    queryFn: () => getAlbum(id),
  });
}

export function useAlbumSummaries() {
  return useQuery({
    queryKey: ALBUM_SUMMARIES_QUERY_KEY,
    queryFn: getAlbumSummaries,
  });
}

export function useCreateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateAlbumRequest) => createAlbum(request),
    // The map's pins come from the summary query, so refresh it to show the new album.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ALBUM_SUMMARIES_QUERY_KEY }),
  });
}

export function useDeleteAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (albumId: string) => deleteAlbum(albumId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ALBUM_SUMMARIES_QUERY_KEY }),
  });
}
