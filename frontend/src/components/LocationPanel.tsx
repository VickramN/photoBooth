import { useLayoutEffect, useRef, useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import type { AlbumSummary } from "../api/albums";
import { errorMessage } from "../api/errorMessages";
import { useDeleteAlbum } from "../albums/useAlbums";
import { AddImagesDialog } from "./AddImagesDialog";
import { locationLabel, type LocationGroup } from "../map/groupByLocation";
import { Carousel } from "./ui/apple-cards-carousel";
import { ConfirmDialog } from "./ConfirmDialog";
import { PolaroidCard } from "./PolaroidCard";

interface LocationPanelProps {
  group: LocationGroup | null;
  onClose: () => void;
  onAddAlbum: () => void;
}

function deleteMessage(album: AlbumSummary): string {
  if (album.imageCount === 0) {
    return `"${album.albumName}" will be permanently deleted.`;
  }
  const photos =
    album.imageCount === 1 ? "1 photo" : `${album.imageCount} photos`;
  return `"${album.albumName}" and its ${photos} will be permanently deleted. This can't be undone.`;
}

export function LocationPanel({
  group,
  onClose,
  onAddAlbum,
}: LocationPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = group !== null;
  const [albumToAddImages, setAlbumToAddImages] = useState<AlbumSummary | null>(
    null,
  );
  const [albumToDelete, setAlbumToDelete] = useState<AlbumSummary | null>(null);
  const deleteAlbum = useDeleteAlbum();

  // Same pattern as CreateAlbumDialog: showModal() for the top layer, focus trap and Escape.

  //Similar to AlbumModal
  useLayoutEffect(() => {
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

  const title = group ? locationLabel(group) : "";

  function cancelDelete() {
    setAlbumToDelete(null);
    // Clears an error from a failed attempt, so it isn't shown for the next album.
    deleteAlbum.reset();
  }

  return (
    // A fragment, so the confirmation is a sibling of the panel's <dialog> rather than
    // nested inside it. Closing the confirmation then can't be mistaken for closing the panel.
    <>
      <dialog
        ref={dialogRef}
        onClose={onClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        aria-labelledby="location-panel-title"
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/40"
      >
        {/*
          Unlike the create form, nothing here needs to survive closing, so the contents
          unmount. Each open starts at the first card and replays the entrance animation.
        */}
        {group && (
          <div className="p-6">
            <div className="mb-2 flex items-center justify-between gap-4">
              <h2
                id="location-panel-title"
                className="text-2xl font-semibold text-gunmetal"
              >
                {title}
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
            <Carousel
              items={[
                ...group.albums.map((album) => (
                  <PolaroidCard
                    key={album.id}
                    album={album}
                    onAddImages={() => setAlbumToAddImages(album)}
                    onDelete={() => setAlbumToDelete(album)}
                  />
                )),
                <AddAlbumCard key="add-album" onClick={onAddAlbum} />,
              ]}
            />
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={albumToDelete !== null}
        title="Delete album?"
        message={albumToDelete ? deleteMessage(albumToDelete) : ""}
        confirmLabel="Delete album"
        pendingLabel="Deleting…"
        pending={deleteAlbum.isPending}
        error={deleteAlbum.isError ? errorMessage(deleteAlbum.error) : null}
        onConfirm={() => {
          if (albumToDelete) {
            deleteAlbum.mutate(albumToDelete.id, { onSuccess: cancelDelete });
          }
        }}
        onCancel={cancelDelete}
      />
      <AddImagesDialog
        key={albumToAddImages?.id ?? "closed"}
        album={albumToAddImages}
        onClose={() => setAlbumToAddImages(null)}
      />
    </>
  );
}

function AddAlbumCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-full w-56 flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-gunmetal/30 text-gunmetal hover:border-gunmetal/60 hover:bg-sand/40"
    >
      <IconPlus aria-hidden="true" className="h-10 w-10" />
      <span className="font-medium">Add album</span>
    </button>
  );
}
