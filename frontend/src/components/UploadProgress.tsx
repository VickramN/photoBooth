import type { UploadSummary } from "../upload/uploadQueue";

const FAILURE_REASONS: Record<string, string> = {
  FILE_TOO_LARGE: "too large",
  INVALID_IMAGE_TYPE: "not a real JPEG or PNG",
  INFECTED_FILE: "flagged by the virus scan",
  NETWORK_ERROR: "connection problem",
  UNAUTHORIZED: "signed out; log in again, then retry",
};

interface UploadProgressProps {
  summary: UploadSummary;
  pausedUntil: number | null;
  onRetry: () => void;
}

export function UploadProgress({
  summary,
  pausedUntil,
  onRetry,
}: UploadProgressProps) {
  const handled = summary.done + summary.failed;
  const percent =
    summary.total === 0 ? 0 : Math.round((handled / summary.total) * 100);

  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={summary.total}
        aria-valuenow={handled}
        aria-label="Photo upload progress"
      >
        <div
          className="h-full bg-blue-600 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="text-sm text-gray-800">
        {summary.finished
          ? `${summary.done} of ${summary.total} photos uploaded.`
          : `Uploading photos: ${handled} of ${summary.total} done.`}
      </p>

      {pausedUntil !== null && (
        <p className="hint">
          Upload limit reached. Resuming automatically at{" "}
          {new Date(pausedUntil).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })}
          .
        </p>
      )}

      {summary.finished && summary.failed > 0 && (
        <div className="alert-error flex flex-col gap-1">
          <p>
            {summary.failed} photo{summary.failed === 1 ? "" : "s"} couldn't be
            uploaded:
          </p>
          <ul className="list-disc pl-5">
            {Object.entries(summary.failuresByCode).map(([code, count]) => (
              <li key={code}>
                {count} {FAILURE_REASONS[code] ?? "upload failed"}
              </li>
            ))}
          </ul>
          {summary.retryableCount > 0 && (
            <button
              type="button"
              className="btn-secondary mt-1 self-start"
              onClick={onRetry}
            >
              Retry {summary.retryableCount} photo
              {summary.retryableCount === 1 ? "" : "s"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
