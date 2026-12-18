import type { ViewerId } from "@ogw_front/stores/viewers";

const HALF = 0.5;
const PERCENT = 100;
const TWO_COLUMNS_FROM = 2;
const FOUR_VIEWERS = 4;

// A sync bridge sits on a separator, between two neighbouring viewers; its position is a percentage along it
interface Bridge {
  key: string;
  viewerIds: [ViewerId, ViewerId];
  position: number;
}

// The third viewer takes the whole bottom row
function cellStyle(index: number, viewerCount: number): Record<string, string> {
  const column = index % TWO_COLUMNS_FROM;
  const row = Math.floor(index / TWO_COLUMNS_FROM);
  const isAlone = index === viewerCount - 1 && column === 0 && row > 0;
  return {
    gridColumn: isAlone ? "1 / 4" : `${column * 2 + 1}`,
    gridRow: `${row * 2 + 1}`,
  };
}

// The neighbours that a separator parts: index pairs and where along the separator their bridge sits
function bridgesOf(viewerIds: readonly ViewerId[], pairs: [number, number, number][]): Bridge[] {
  return pairs.flatMap(([first, second, position]) => {
    const firstId = viewerIds[first];
    const secondId = viewerIds[second];
    if (firstId === undefined || secondId === undefined) {
      return [];
    }
    return [
      {
        key: `${firstId}-${secondId}`,
        viewerIds: [firstId, secondId],
        position: position * PERCENT,
      },
    ];
  });
}

// The bridges on the separator between the columns: it is parted in two by the row separator with four viewers
function bridgesBetweenColumns(viewerIds: readonly ViewerId[], rowFraction: number): Bridge[] {
  if (viewerIds.length !== FOUR_VIEWERS) {
    return bridgesOf(viewerIds, [[0, 1, HALF]]);
  }
  return bridgesOf(viewerIds, [
    [0, 1, rowFraction / 2],
    [2, 3, (1 + rowFraction) / 2],
  ]);
}

// The bridges on the separator between the rows; with three viewers, the bottom one neighbours both top ones
function bridgesBetweenRows(viewerIds: readonly ViewerId[], columnFraction: number): Bridge[] {
  const bottomRight = viewerIds.length === FOUR_VIEWERS ? 3 : 2;
  return bridgesOf(viewerIds, [
    [0, 2, columnFraction / 2],
    [1, bottomRight, (1 + columnFraction) / 2],
  ]);
}

export { bridgesBetweenColumns, bridgesBetweenRows, cellStyle };
export type { Bridge };
