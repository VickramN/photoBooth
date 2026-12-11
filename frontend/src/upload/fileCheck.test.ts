import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, checkFiles } from "./fileCheck";

function fakeFile(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("checkFiles", () => {
  it("accepts JPEG and PNG files within the size limit", () => {
    const jpeg = fakeFile("a.jpg", "image/jpeg", 1000);
    const png = fakeFile("b.png", "image/png", MAX_FILE_BYTES);

    expect(checkFiles([jpeg, png])).toEqual({
      accepted: [jpeg, png],
      skipped: [],
    });
  });

  it("skips other types, including HEIC and files with no type", () => {
    const heic = fakeFile("c.heic", "image/heic", 1000);
    const unknown = fakeFile("d", "", 1000);

    const { accepted, skipped } = checkFiles([heic, unknown]);

    expect(accepted).toEqual([]);
    expect(skipped.map((s) => s.reason)).toEqual(["type", "type"]);
  });

  it("skips files over 20 MB", () => {
    const big = fakeFile("e.jpg", "image/jpeg", MAX_FILE_BYTES + 1);

    expect(checkFiles([big]).skipped).toEqual([{ file: big, reason: "size" }]);
  });
});
