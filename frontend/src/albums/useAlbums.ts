import { useQuery } from "@tanstack/react-query";
import { getAlbumSummaries } from "../api/albums";

export const ALBUM_SUMMARIES_QUERY_KEY = ["albums", "summary"] as const;

export function useAlbumSummaries() {
  return useQuery({
    queryKey: ALBUM_SUMMARIES_QUERY_KEY,
    queryFn: getAlbumSummaries,
  });
}
