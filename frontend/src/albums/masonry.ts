export interface MasonryItem {
  width: number | null;
  height: number | null;
}

export function relativeHeight(item: MasonryItem): number {
  return item.width && item.height ? item.height / item.width : 1;
}

//Puts each item in the currently shortest columns
export function layoutMasonry<T extends MasonryItem>(
  items: T[],
  columnCount: number,
): T[][] {
  const count = Math.max(1, columnCount);
  const columns: T[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);

  for (const item of items) {
    let shortest = 0;
    for (let i = 1; i < count; i++) {
      if (heights[i] < heights[shortest]) {
        shortest = i;
      }
    }

    columns[shortest].push(item);
    heights[shortest] += relativeHeight(item);
  }

  return columns;
}

export function columnsForWidth(width: number): number {
  return Math.min(5, Math.max(2, Math.floor(width / 260)));
}
