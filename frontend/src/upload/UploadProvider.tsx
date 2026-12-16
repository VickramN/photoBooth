import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ALBUM_SUMMARIES_QUERY_KEY } from "../albums/useAlbums";
import { uploadImage } from "../api/images";
import { UploadQueue, summarize, type QueueState } from "./uploadQueue";
import { UploadsContext, type UploadsValue } from "./uploadContext";
import type { UploadAlbum } from "./uploadQueue";

const EMPTY_STATE: QueueState = { items: [], pausedUntil: null };

export function UploadProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<QueueState>(EMPTY_STATE);
  const queueRef = useRef<UploadQueue | null>(null);

  // One queue for the whole app, created the first time something is uploaded.
  const getQueue = useCallback(() => {
    if (!queueRef.current) {
      const queue = new UploadQueue({
        // uploadImage already takes (albumId, file), the same shape the queue calls.
        upload: uploadImage,
        // After reset(), a discarded queue may still have uploads finishing. Only the
        // current queue is allowed to update what's on screen.
        onChange: (next) => {
          if (queueRef.current === queue) {
            setState(next);
          }
        },
      });
      queueRef.current = queue;
    }
    return queueRef.current;
  }, []);

  const add = useCallback(
    (album: UploadAlbum, files: File[]) => getQueue().add(album, files),
    [getQueue],
  );
  const retryFailed = useCallback(() => queueRef.current?.retryFailed(), []);
  const clearSettled = useCallback(() => queueRef.current?.clearSettled(), []);
  // For logging out: drops the queue, so the next account starts with an empty tray.
  const reset = useCallback(() => {
    queueRef.current = null;
    setState(EMPTY_STATE);
  }, []);

  const summary = useMemo(() => summarize(state.items), [state.items]);

  // New photos change albums' covers and photo counts, so refresh the map's data when done.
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

  const value = useMemo<UploadsValue>(
    () => ({
      items: state.items,
      summary,
      pausedUntil: state.pausedUntil,
      add,
      retryFailed,
      clearSettled,
      reset,
    }),
    [state, summary, add, retryFailed, clearSettled, reset],
  );

  return <UploadsContext value={value}>{children}</UploadsContext>;
}
