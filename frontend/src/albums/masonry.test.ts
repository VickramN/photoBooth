import { describe, expect, it } from "vitest";
import { columnsForWidth, layoutMasonry } from "./masonry";

function photo(id: string, width: number | null, height: number | null) {
  return { id, width, height };
}

const ids = (columns: { id: string }[][]) =>
  columns.map((column) => column.map((item) => item.id));

describe("layoutMasonry", () => {
  it("returns empty columns for no items", () => {
    expect(layoutMasonry([], 3)).toEqual([[], [], []]);
  });

  it("fills one per column first, left to right", () => {
    const columns = layoutMasonry(
      [photo("a", 1, 1), photo("b", 1, 1), photo("c", 1, 1)],
      3,
    );
    expect(ids(columns)).toEqual([["a"], ["b"], ["c"]]);
  });

  it("puts each item in the shortest column, ties going left", () => {
    // "tall" is twice as high as wide, so column 0 stays the tallest until column 1 catches up.
    const columns = layoutMasonry(
      [
        photo("tall", 1, 2),
        photo("s1", 1, 1),
        photo("s2", 1, 1),
        photo("s3", 1, 1),
      ],
      2,
    );
    expect(ids(columns)).toEqual([
      ["tall", "s3"],
      ["s1", "s2"],
    ]);
  });

  it("treats images without a stored size as square", () => {
    const columns = layoutMasonry(
      [photo("old", null, null), photo("wide", 2, 1), photo("next", 1, 1)],
      2,
    );
    // "old" counts as 1, "wide" as 0.5, so "next" goes to the shorter right column.
    expect(ids(columns)).toEqual([["old"], ["wide", "next"]]);
  });
});

describe("columnsForWidth", () => {
  it("uses 2 columns on phones, 3 in the modal and up to 5 on wide screens", () => {
    expect(columnsForWidth(375)).toBe(2);
    expect(columnsForWidth(850)).toBe(3);
    expect(columnsForWidth(2560)).toBe(5);
  });
});
