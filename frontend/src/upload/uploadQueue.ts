import { ApiError } from "../api/client";

export type UploadStatus = "waiting" | "uploading" | "done" | "failed";

export interface UploadAlbum {
  id: string;
  name: string;
}
export interface UploadItem {
  id: number;
  albumId: string;
  albumName: string;
  file: File;
  status: UploadStatus;
  attempts: number;
  errorCode?: string;
  // Failed items only: true when trying again could work (network trouble, server errors).
  retryable?: boolean;
}

export interface QueueState {
  items: UploadItem[];
  // When the server's rate limit paused the queue: the time (ms since epoch) it resumes.
  pausedUntil: number | null;
}

export interface QueueOptions {
  upload: (albumId: string, file: File) => Promise<unknown>;
  onChange: (state: QueueState) => void;
  concurrency?: number;
  maxAttempts?: number;
  // Injected so tests can skip real waiting.
  wait?: (ms: number) => Promise<void>;
}

const PERMANENT_CODES = new Set([
  "FILE_TOO_LARGE",
  "INVALID_IMAGE_TYPE",
  "INFECTED_FILE",
  "ALBUM_NOT_FOUND",
  "VALIDATION_FAILED",
]);

const DEFAULT_RATE_LIMIT_WAIT_SECONDS = 60;

type Outcome =
  | { kind: "rateLimited"; waitSeconds: number }
  | { kind: "permanent"; code: string }
  | { kind: "temporary"; code: string }
  | { kind: "needsUser"; code: string };

function classify(error: unknown): Outcome {
  if (!(error instanceof ApiError)) {
    return { kind: "temporary", code: "UNKNOWN" };
  }
  if (error.status === 429) {
    return {
      kind: "rateLimited",
      waitSeconds: error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_WAIT_SECONDS,
    };
  }
  if (PERMANENT_CODES.has(error.code)) {
    return { kind: "permanent", code: error.code };
  }
  if (error.status === 0 || error.status >= 500) {
    return { kind: "temporary", code: error.code };
  }
  // Anything else (for example 401 after the session expired) won't fix itself by retrying
  // right away, but can work after the user acts, so it stays retryable by hand.
  return { kind: "needsUser", code: error.code };
}

const defaultWait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export class UploadQueue {
  private readonly upload: QueueOptions["upload"];
  private readonly onChange: QueueOptions["onChange"];
  private readonly concurrency: number;
  private readonly maxAttempts: number;
  private readonly wait: (ms: number) => Promise<void>;

  private items: UploadItem[] = [];
  private nextId = 0;
  private active = 0;
  private pausedUntil: number | null = null;

  constructor(options: QueueOptions) {
    this.upload = options.upload;
    this.onChange = options.onChange;
    this.concurrency = options.concurrency ?? 3;
    this.maxAttempts = options.maxAttempts ?? 3;
    this.wait = options.wait ?? defaultWait;
  }

  add(album: UploadAlbum, files: File[]) {
    for (const file of files) {
      this.items.push({
        id: this.nextId++,
        albumId: album.id,
        albumName: album.name,
        file,
        status: "waiting",
        attempts: 0,
      });
    }
    this.pump();
  }

  retryFailed() {
    for (const item of this.items) {
      if (item.status === "failed" && item.retryable) {
        item.status = "waiting";
        item.attempts = 0;
        item.errorCode = undefined;
        item.retryable = undefined;
      }
    }
    this.pump();
  }

  clearSettled() {
    this.items = this.items.filter(
      (items) => items.status === "waiting" || items.status === "uploading",
    );
    this.emit();
  }

  private emit() {
    this.onChange({
      items: this.items.map((item) => ({ ...item })),
      pausedUntil: this.pausedUntil,
    });
  }

  // Starts as many waiting uploads as there are free slots.
  private pump() {
    while (this.pausedUntil === null && this.active < this.concurrency) {
      const next = this.items.find((item) => item.status === "waiting");
      if (!next) {
        break;
      }
      next.status = "uploading";
      this.active++;
      void this.run(next);
    }
    this.emit();
  }

  private async run(item: UploadItem) {
    for (;;) {
      try {
        await this.upload(item.albumId, item.file);
        item.status = "done";
        break;
      } catch (error) {
        const outcome = classify(error);

        if (outcome.kind === "rateLimited") {
          // Put the file back in line and stop starting new uploads until the limit resets.
          item.status = "waiting";
          this.pause(outcome.waitSeconds);
          break;
        }
        if (outcome.kind === "permanent") {
          this.fail(item, outcome.code, false);
          break;
        }
        if (outcome.kind === "needsUser") {
          this.fail(item, outcome.code, true);
          break;
        }

        item.attempts++;
        if (item.attempts >= this.maxAttempts) {
          this.fail(item, outcome.code, true);
          break;
        }
        // Wait 1s, then 2s, then 4s... before trying the same file again.
        this.emit();
        await this.wait(1000 * 2 ** (item.attempts - 1));
      }
    }
    this.active--;
    this.pump();
  }

  private fail(item: UploadItem, code: string, retryable: boolean) {
    item.status = "failed";
    item.errorCode = code;
    item.retryable = retryable;
  }

  private pause(seconds: number) {
    if (this.pausedUntil !== null) {
      return;
    }
    this.pausedUntil = Date.now() + seconds * 1000;
    this.emit();
    void this.wait(seconds * 1000).then(() => {
      this.pausedUntil = null;
      this.pump();
    });
  }
}

export interface UploadSummary {
  total: number;
  done: number;
  failed: number;
  inProgress: number;
  finished: boolean;
  retryableCount: number;
  failuresByCode: Record<string, number>;
}

export function summarize(items: UploadItem[]): UploadSummary {
  const failuresByCode: Record<string, number> = {};
  let done = 0;
  let failed = 0;
  let retryableCount = 0;
  for (const item of items) {
    if (item.status === "done") {
      done++;
    } else if (item.status === "failed") {
      failed++;
      const code = item.errorCode ?? "UNKNOWN";
      failuresByCode[code] = (failuresByCode[code] ?? 0) + 1;
      if (item.retryable) {
        retryableCount++;
      }
    }
  }
  const inProgress = items.length - done - failed;
  return {
    total: items.length,
    done,
    failed,
    inProgress,
    finished: items.length > 0 && inProgress === 0,
    retryableCount,
    failuresByCode,
  };
}
export interface AlbumUploads {
  albumId: string;
  albumName: string;
  items: UploadItem[];
  summary: UploadSummary;
}

// Splits the queue into one group per album, in the order each album was first added,
// so the tray can show a row and a progress count for each.
export function summarizeByAlbum(items: UploadItem[]): AlbumUploads[] {
  const groups = new Map<string, UploadItem[]>();
  for (const item of items) {
    const group = groups.get(item.albumId);
    if (group) {
      group.push(item);
    } else {
      groups.set(item.albumId, [item]);
    }
  }
  return [...groups.values()].map((albumItems) => ({
    albumId: albumItems[0].albumId,
    albumName: albumItems[0].albumName,
    items: albumItems,
    summary: summarize(albumItems),
  }));
}
