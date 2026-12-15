import { useEffect, useRef, useState } from "react";
import type { AlbumSummary } from "@/api/albums";
import type { SkippedFile } from "@/upload/fileCheck";
import { useUploadQueue } from "@/upload/useUploadQueue";
import { ImageDropzone } from "./ImageDropzone";
import { UploadProgress } from "./UploadProgress";

interface AddImagesDialogProps {
  album: AlbumSummary | null;
  onClose: () => void;
}

export function AddImagesDialog({ album, onClose }: AddImagesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = album !== null;
  const [photos, setPhotos] = useState<File[]>([]);
  const [skipped, setSkipped] = useState<SkippedFile[]>([]);
  const [started, setStarted] = useState(false);
  const uploads = useUploadQueue();

  const uploading = started && !uploads.summary.finished;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleUpload() {
    if (!album || photos.length === 0) {
      return;
    }
    uploads.start(album.id, photos);
    setStarted(true);
  }
  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        if (uploading) {
          event.preventDefault();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !uploading) {
          onClose();
        }
      }}
      aria-labelledby="add-images-title"
      className="m-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="add-images-title" className="text-2xl font-semibold">
            Add photos to {album?.albumName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            disabled={uploading}
            className="rounded-md px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100 disabled:opacity-40"
          >
            &times;
          </button>
        </div>
        {started ? (
          <div className="form-stack">
            <UploadProgress
              summary={uploads.summary}
              pausedUntil={uploads.pausedUntil}
              onRetry={uploads.retryFailed}
            />
            <button
              type="button"
              className="btn-primary"
              disabled={!uploads.summary.finished}
              onClick={onClose}
            >
              {uploads.summary.finished ? "Done" : "Uploading…"}
            </button>
          </div>
        ) : (
          <div className="form-stack">
            <ImageDropzone
              files={photos}
              skipped={skipped}
              onChange={(files, newSkipped) => {
                setPhotos(files);
                setSkipped(newSkipped);
              }}
            />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={photos.length === 0}
                onClick={handleUpload}
              >
                {photos.length === 1
                  ? "Upload 1 photo"
                  : `Upload ${photos.length} photos`}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
