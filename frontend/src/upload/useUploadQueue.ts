import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ALBUM_SUMMARIES_QUERY_KEY } from "../albums/useAlbums";
import { uploadImage } from "../api/images";
import { UploadQueue, summarize, type QueueState } from "./uploadQueue";

export function useUploadQueue() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<QueueState>({
    items: [],
    pausedUntil: null,
  });
  const queueRef = useRef<UploadQueue | null>(null);

  const start = useCallback((albumId: string, files: File[]) => {
    const queue = new UploadQueue({
      upload: (file) => uploadImage(albumId, file),
      onChange: setState,
    });
    queueRef.current = queue;
    queue.add(files);
  }, []);

  const retryFailed = useCallback(() => queueRef.current?.retryFailed(), []);

  const summary = useMemo(() => summarize(state.items), [state.items]);

  // New photos change the album's cover and photo count, so refresh the map's data when done.
  useEffect(() => {
    if (summary.finished && summary.done > 0) {
      void queryClient.invalidateQueries({
        queryKey: ALBUM_SUMMARIES_QUERY_KEY,
      });
    }
  }, [summary.finished, summary.done, queryClient]);

  // Closing or reloading the tab would stop the uploads, so ask the browser to confirm first.
  useEffect(() => {
    if (summary.inProgress === 0) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [summary.inProgress]);

  return { pausedUntil: state.pausedUntil, summary, start, retryFailed };
}
