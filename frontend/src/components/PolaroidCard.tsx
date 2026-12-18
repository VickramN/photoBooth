import type { AlbumSummary } from "@/api/albums";
import { formatTripDates } from "@/albums/tripDates";
import { ActionMenu } from "./ActionMenu";
import { Link, useLocation } from "react-router";
import { useRef } from "react";
import type { AlbumLocationState } from "@/albums/albumNavigation";
import { setAlbumOrigin } from "@/albums/albumOrigin";

interface PolaroidCardProps {
  album: AlbumSummary;
  onDelete: () => void;
  onAddImages: () => void;
}

export function PolaroidCard({
  album,
  onDelete,
  onAddImages,
}: PolaroidCardProps) {
  const tripDates = formatTripDates(album.tripStartDate, album.tripEndDate);
  const photoLabel = album.imageCount === 1 ? "photo" : "photos";
  const location = useLocation();
  const articleRef = useRef<HTMLElement>(null);

  return (
    <article
      ref={articleRef}
      data-album-card={album.id}
      className="relative w-56 rounded-sm bg-white p-3 pb-4 shadow-md"
    >
      <Link
        to={`/albums/${album.id}`}
        onClick={() => {
          if (articleRef.current) {
            setAlbumOrigin(
              album.id,
              articleRef.current.getBoundingClientRect(),
            );
          }
        }}
        state={
          {
            backgroundLocation: location,
            openedFromMap: true,
          } satisfies AlbumLocationState
        }
        className="block rounded-sm"
      >
        <div className="relative aspect-square overflow-hidden bg-sand">
          {album.coverUrl ? (
            <img
              src={album.coverUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gunmetal/60">
              No photos yet
            </div>
          )}
          <span className="absolute right-2 top-2 rounded-full bg-gunmetal/80 px-2 py-0.5 text-xs font-medium text-white">
            {album.imageCount} {photoLabel}
          </span>
        </div>

        <h3 className="mt-3 truncate font-semibold text-gunmetal">
          {album.albumName}
        </h3>
        <p className="min-h-5 text-sm text-gunmetal/70">{tripDates}</p>
      </Link>
      <ActionMenu
        label={`Actions for ${album.albumName}`}
        items={[
          { label: "Add Images", onSelect: onAddImages },
          { label: "Delete Album", onSelect: onDelete, destructive: true },
        ]}
        className="absolute top-5 left-5"
      />
    </article>
  );
}
