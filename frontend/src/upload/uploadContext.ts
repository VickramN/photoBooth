import { createContext, useContext } from "react";
import type { UploadItem, UploadSummary, UploadAlbum } from "./uploadQueue";

export interface UploadsValue {
  items: UploadItem[];
  summary: UploadSummary;
  pausedUntil: number | null;
  add: (album: UploadAlbum, files: File[]) => void;
  retryFailed: () => void;
  clearSettled: () => void;
  reset: () => void;
}

// null means "no provider above this component", which the hook below turns into a clear error.
export const UploadsContext = createContext<UploadsValue | null>(null);

export function useUploads(): UploadsValue {
  const value = useContext(UploadsContext);
  if (!value) {
    throw new Error("useUploads must be used inside UploadProvider");
  }
  return value;
}
