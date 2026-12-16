import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import {
  UploadQueue,
  summarize,
  summarizeByAlbum,
  type QueueState,
} from "./uploadQueue";

function files(count: number): File[] {
  return Array.from(
    { length: count },
    (_, i) => new File(["x"], `photo-${i}.jpg`, { type: "image/jpeg" }),
  );
}
const ALBUM = { id: "album-1", name: "Album 1" };

// Lets pending promise callbacks run before the test checks the result.
async function settle() {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

function setup(
  upload: (_albumId: string, file: File) => Promise<unknown>,
  wait = vi.fn(() => Promise.resolve()),
) {
  let state: QueueState = { items: [], pausedUntil: null };
  const queue = new UploadQueue({
    upload,
    wait,
    onChange: (next) => (state = next),
  });
  return { queue, wait, latest: () => state };
}

describe("UploadQueue", () => {
  it("uploads every file, never more than 3 at a time", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const releases: Array<() => void> = [];
    const upload = vi.fn(() => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      return new Promise<void>((resolve) =>
        releases.push(() => {
          inFlight--;
          resolve();
        }),
      );
    });
    const { queue, latest } = setup(upload);

    queue.add(ALBUM, files(5));
    expect(upload).toHaveBeenCalledTimes(3);

    while (releases.length > 0) {
      releases.shift()!();
      await settle();
    }

    expect(maxInFlight).toBe(3);
    expect(upload).toHaveBeenCalledTimes(5);
    expect(summarize(latest().items)).toMatchObject({
      total: 5,
      done: 5,
      finished: true,
    });
  });

  it("does not retry permanent failures", async () => {
    const upload = vi.fn(() =>
      Promise.reject(new ApiError(400, "FILE_TOO_LARGE")),
    );
    const { queue, latest } = setup(upload);

    queue.add(ALBUM, files(1));
    await settle();

    expect(upload).toHaveBeenCalledTimes(1);
    expect(latest().items[0]).toMatchObject({
      status: "failed",
      errorCode: "FILE_TOO_LARGE",
      retryable: false,
    });
  });

  it("retries temporary failures, then marks them retryable", async () => {
    const upload = vi.fn(() => Promise.reject(new ApiError(503, "UNKNOWN")));
    const { queue, wait, latest } = setup(upload);

    queue.add(ALBUM, files(1));
    await settle();

    expect(upload).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenNthCalledWith(1, 1000);
    expect(wait).toHaveBeenNthCalledWith(2, 2000);
    expect(latest().items[0]).toMatchObject({
      status: "failed",
      retryable: true,
    });
  });

  it("succeeds when a temporary failure clears up", async () => {
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR"))
      .mockResolvedValueOnce({});
    const { queue, latest } = setup(upload);

    queue.add(ALBUM, files(1));
    await settle();

    expect(upload).toHaveBeenCalledTimes(2);
    expect(latest().items[0].status).toBe("done");
  });

  it("pauses on 429 for Retry-After, then resumes", async () => {
    let resume: () => void = () => {};
    const wait = vi.fn(
      () => new Promise<void>((resolve) => (resume = resolve)),
    );
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(429, "RATE_LIMITED", undefined, 120))
      .mockResolvedValue({});
    const { queue, latest } = setup(upload, wait);

    queue.add(ALBUM, files(1));
    await settle();

    expect(wait).toHaveBeenCalledWith(120_000);
    expect(latest().pausedUntil).not.toBeNull();
    expect(latest().items[0].status).toBe("waiting");

    resume();
    await settle();

    expect(latest().pausedUntil).toBeNull();
    expect(latest().items[0].status).toBe("done");
  });

  it("retryFailed only retries failures that can succeed", async () => {
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(422, "INFECTED_FILE"))
      .mockRejectedValueOnce(new ApiError(401, "UNAUTHORIZED"))
      .mockResolvedValue({});
    const { queue, latest } = setup(upload);

    queue.add(ALBUM, files(2));
    await settle();
    expect(summarize(latest().items)).toMatchObject({
      failed: 2,
      retryableCount: 1,
    });

    queue.retryFailed();
    await settle();

    expect(summarize(latest().items)).toMatchObject({
      done: 1,
      failed: 1,
      failuresByCode: { INFECTED_FILE: 1 },
    });
  });

  it("uploads each file to its own album", async () => {
    const upload = vi.fn(() => Promise.resolve({}));
    const { queue } = setup(upload);
    const [photoA, photoB] = files(2);

    queue.add({ id: "album-a", name: "A" }, [photoA]);
    queue.add({ id: "album-b", name: "B" }, [photoB]);
    await settle();

    expect(upload).toHaveBeenNthCalledWith(1, "album-a", photoA);
    expect(upload).toHaveBeenNthCalledWith(2, "album-b", photoB);
  });

  it("clearSettled removes finished items and keeps running ones", async () => {
    let release: () => void = () => {};
    const upload = vi
      .fn()
      .mockResolvedValueOnce({})
      .mockImplementationOnce(
        () => new Promise<void>((resolve) => (release = resolve)),
      );
    const { queue, latest } = setup(upload);

    queue.add(ALBUM, files(2));
    await settle();
    expect(summarize(latest().items)).toMatchObject({ done: 1, inProgress: 1 });

    queue.clearSettled();
    expect(latest().items).toHaveLength(1);
    expect(latest().items[0].status).toBe("uploading");

    // The running upload still finishes normally after the others were cleared.
    release();
    await settle();
    expect(latest().items[0].status).toBe("done");
  });

  it("summarizeByAlbum gives each album its own counts, in the order added", async () => {
    const upload = vi.fn(() => Promise.resolve({}));
    const { queue, latest } = setup(upload);

    queue.add({ id: "a", name: "Paris" }, files(5));
    queue.add({ id: "b", name: "Tokyo" }, files(4));
    await settle();

    const albums = summarizeByAlbum(latest().items);
    expect(albums.map((album) => album.albumName)).toEqual(["Paris", "Tokyo"]);
    expect(albums[0].summary).toMatchObject({ total: 5, done: 5 });
    expect(albums[1].summary).toMatchObject({ total: 4, done: 4 });
  });
});
