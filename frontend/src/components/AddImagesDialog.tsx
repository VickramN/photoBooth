import { useEffect, useRef, useState } from "react";
import type { AlbumSummary } from "@/api/albums";
import type { SkippedFile } from "@/upload/fileCheck";
import { useUploads } from "@/upload/uploadContext";
import { ImageDropzone } from "./ImageDropzone";

interface AddImagesDialogProps {
  album: AlbumSummary | null;
  onClose: () => void;
}

export function AddImagesDialog({ album, onClose }: AddImagesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = album !== null;
  const [photos, setPhotos] = useState<File[]>([]);
  const [skipped, setSkipped] = useState<SkippedFile[]>([]);
  const { add } = useUploads();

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
    // Hand the photos to the shared queue and close; progress continues in the tray.
    add({ id: album.id, name: album.albumName }, photos);
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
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
            className="rounded-md px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100"
          >
            &times;
          </button>
        </div>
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
      </div>
    </dialog>
  );
}
