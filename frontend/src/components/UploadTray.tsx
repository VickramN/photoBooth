import { useId, useMemo, useState } from "react";
import { IconX } from "@tabler/icons-react";
import { useUploads } from "../upload/uploadContext";
import { summarizeByAlbum, type UploadSummary } from "../upload/uploadQueue";

const FAILURE_REASONS: Record<string, string> = {
  FILE_TOO_LARGE: "too large",
  INVALID_IMAGE_TYPE: "not a real JPEG or PNG",
  INFECTED_FILE: "flagged by the virus scan",
  NETWORK_ERROR: "connection problem",
  UNAUTHORIZED: "signed out; log in again, then retry",
  ALBUM_NOT_FOUND: "album was deleted",
};

function photos(count: number) {
  return `${count} photo${count === 1 ? "" : "s"}`;
}

function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function rowStatus(summary: UploadSummary) {
  if (!summary.finished) {
    return `${summary.done + summary.failed} of ${summary.total}`;
  }
  if (summary.failed === 0) {
    return `${photos(summary.done)} uploaded`;
  }
  return `${summary.done} uploaded, ${summary.failed} failed`;
}

export function UploadTray() {
  const { items, summary, pausedUntil, retryFailed, clearSettled } =
    useUploads();
  const albums = useMemo(() => summarizeByAlbum(items), [items]);
  // The album whose failed files are listed, or null when none is open.
  const [detailsFor, setDetailsFor] = useState<string | null>(null);
  const idBase = useId();

  const visible = summary.total > 0;
  const albumCount =
    albums.length === 1 ? "1 album" : `${albums.length} albums`;
  const title = summary.finished
    ? "Uploads finished"
    : `Uploading to ${albumCount}`;

  // Read out by screen readers. It only changes when the stage changes (started, paused,
  // finished), not on every photo, so it doesn't interrupt 40 times.
  let announcement = "";
  if (!visible) {
    // Nothing to show or announce.
  } else if (pausedUntil !== null) {
    announcement =
      "Uploads paused by the upload limit. They'll resume automatically.";
  } else if (!summary.finished) {
    announcement = `Uploading ${photos(summary.total)} to ${albumCount}.`;
  } else if (summary.failed === 0) {
    announcement = `${photos(summary.done)} uploaded.`;
  } else {
    announcement = `${summary.failed} of ${photos(summary.total)} failed to upload.`;
  }

  function dismiss() {
    clearSettled();
    setDetailsFor(null);
  }

  return (
    <>
      {/*
        Always in the page, even when empty: screen readers only announce changes to a live
        region that already existed, so one that appears with its text may be skipped.
      */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {visible && (
        // Above the New album button on phones, where the tray is nearly full width;
        // lower on wider screens, where the two don't overlap.
        <div className="fixed bottom-24 left-1/2 z-1000 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-lg bg-white p-4 shadow-lg ring-1 ring-black/5 sm:bottom-10">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-gunmetal">{title}</p>
            {summary.finished && (
              <button
                type="button"
                aria-label="Dismiss"
                onClick={dismiss}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-100"
              >
                <IconX aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>

          {pausedUntil !== null && (
            <p className="hint mt-1">
              Upload limit reached. Resuming at {formatTime(pausedUntil)}.
            </p>
          )}

          <ul className="mt-2 max-h-60 divide-y divide-gray-100 overflow-y-auto">
            {albums.map((album) => {
              const detailsId = `${idBase}-${album.albumId}`;
              const showFailures =
                album.summary.finished && album.summary.failed > 0;
              const open = detailsFor === album.albumId;
              const failedItems = album.items.filter(
                (item) => item.status === "failed",
              );

              return (
                <li key={album.albumId} className="py-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-gunmetal">
                      {album.albumName}
                    </span>
                    <span className="shrink-0 text-gray-600">
                      {rowStatus(album.summary)}
                    </span>
                  </div>

                  {!album.summary.finished && (
                    <div
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={album.summary.total}
                      aria-valuenow={album.summary.done + album.summary.failed}
                      aria-label={`Upload progress for ${album.albumName}`}
                    >
                      <div
                        className="h-full bg-gunmetal transition-all"
                        style={{
                          width: `${Math.round(
                            ((album.summary.done + album.summary.failed) /
                              album.summary.total) *
                              100,
                          )}%`,
                        }}
                      />
                    </div>
                  )}

                  {showFailures && (
                    <>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={detailsId}
                        onClick={() =>
                          setDetailsFor(open ? null : album.albumId)
                        }
                        className="link mt-1 text-xs"
                      >
                        {open ? "Hide details" : "Details"}
                      </button>
                      {open && (
                        <ul id={detailsId} className="mt-1 text-xs">
                          {failedItems.map((item) => (
                            <li
                              key={item.id}
                              className="flex justify-between gap-3 py-0.5"
                            >
                              <span className="truncate text-gunmetal">
                                {item.file.name}
                              </span>
                              <span className="shrink-0 text-gray-600">
                                {FAILURE_REASONS[item.errorCode ?? ""] ??
                                  "upload failed"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>

          {summary.retryableCount > 0 && (
            <button
              type="button"
              className="btn-secondary mt-2"
              onClick={retryFailed}
            >
              Retry {photos(summary.retryableCount)}
            </button>
          )}
        </div>
      )}
    </>
  );
}
