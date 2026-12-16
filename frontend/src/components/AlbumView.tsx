import { useEffect, useMemo, useRef, useState } from "react";
import {
  IconArrowLeft,
  IconArrowsDiagonal,
  IconArrowsDiagonalMinimize2,
} from "@tabler/icons-react";
import { errorMessage } from "../api/errorMessages";
import type { ImageResponse } from "../api/images";
import { useAlbum } from "../albums/useAlbums";
import { columnsForWidth, layoutMasonry } from "../albums/masonry";
import { formatTripDates } from "../albums/tripDates";

interface AlbumViewProps {
  albumId: string;
  // "modal" shows the expand button; "page" shows the button that shrinks it back to a modal.
  variant: "modal" | "page";
  titleId: string;
  onBack: () => void;
  onToggleSize: () => void;
}

const ICON_BUTTON =
  "flex h-10 w-10 items-center justify-center rounded-full text-gunmetal hover:bg-black/5";

export function AlbumView({
  albumId,
  variant,
  titleId,
  onBack,
  onToggleSize,
}: AlbumViewProps) {
  const { data: album, isPending, isError, error } = useAlbum(albumId);
  const tripDates = album
    ? formatTripDates(album.tripStartDate, album.tripEndDate)
    : null;
  // The full page's title is the page's main heading; in the modal it sits under the map page's.
  const Heading = variant === "page" ? "h1" : "h2";

  return (
    <div className="flex flex-col gap-4">
      {/* Three columns, so the title stays centered even though the two buttons differ. */}
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-4">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className={ICON_BUTTON}
        >
          <IconArrowLeft aria-hidden="true" className="h-6 w-6" />
        </button>
        <div className="min-w-0 text-center">
          <Heading
            id={titleId}
            className="truncate text-2xl font-semibold text-gunmetal"
          >
            {album?.albumName ?? "Album"}
          </Heading>
          {/* Always rendered, like the polaroid's dates, so the header doesn't jump when they load. */}
          <p className="min-h-5 text-sm text-gunmetal/70">{tripDates}</p>
        </div>
        <button
          type="button"
          aria-label={
            variant === "modal" ? "Expand to full page" : "Show over the map"
          }
          onClick={onToggleSize}
          className={ICON_BUTTON}
        >
          {variant === "modal" ? (
            <IconArrowsDiagonal aria-hidden="true" className="h-6 w-6" />
          ) : (
            <IconArrowsDiagonalMinimize2
              aria-hidden="true"
              className="h-6 w-6"
            />
          )}
        </button>
      </header>

      {isPending && (
        <p className="text-center text-sm text-gunmetal/70">Loading photos…</p>
      )}
      {isError && (
        <p role="alert" className="alert-error">
          {errorMessage(error)}
        </p>
      )}
      {album && album.images.length === 0 && (
        <p className="text-center text-sm text-gunmetal/70">
          No photos in this album yet.
        </p>
      )}
      {album && album.images.length > 0 && <PhotoGrid images={album.images} />}
    </div>
  );
}

function PhotoGrid({ images }: { images: ImageResponse[] }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Measure the grid itself, not the window: the same grid is narrower in the modal than on the full page.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const columnCount = columnsForWidth(width);
  const columns = useMemo(
    () => layoutMasonry(images, columnCount),
    [images, columnCount],
  );
  // Tells the browser how wide each photo will be shown, so it can pick the smallest file that's sharp enough.
  const columnWidth = width > 0 ? Math.ceil(width / columnCount) : 640;

  return (
    <div ref={gridRef} className="flex gap-2">
      {columns.map((column, columnIndex) => (
        <div key={columnIndex} className="flex min-w-0 flex-1 flex-col gap-2">
          {column.map((image) => (
            <img
              key={image.id}
              src={image.mediumUrl}
              srcSet={`${image.smallUrl} 640w, ${image.mediumUrl} 1600w`}
              sizes={`${columnWidth}px`}
              alt={`Photo ${images.indexOf(image) + 1} of ${images.length}`}
              loading="lazy"
              decoding="async"
              // Reserves the photo's space before it loads, so the grid doesn't jump around.
              style={{
                aspectRatio:
                  image.width && image.height
                    ? `${image.width} / ${image.height}`
                    : "1 / 1",
              }}
              className="w-full rounded-sm bg-black/5 object-cover"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
