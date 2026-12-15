import { useEffect, useRef } from "react";
import { IconPlus } from "@tabler/icons-react";
import { locationLabel, type LocationGroup } from "@/map/groupByLocation";
import { Carousel } from "./ui/apple-cards-carousel";
import { PolaroidCard } from "./PolaroidCard";

interface LocationPanelProps {
  group: LocationGroup | null;
  onClose: () => void;
  onAddAlbum: () => void;
}

export function LocationPanel({
  group,
  onClose,
  onAddAlbum,
}: LocationPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = group !== null;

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

  const title = group ? locationLabel(group) : "";

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      aria-labelledby="location-panel-title"
      className="m-auto max-h-[90dvh] 2-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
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
                <PolaroidCard key={album.id} album={album} />
              )),
              <AddAlbumCard key="add-album" onClick={onAddAlbum} />,
            ]}
          />
        </div>
      )}
    </dialog>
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
      <span className="font-medium">Add Album</span>
    </button>
  );
}
