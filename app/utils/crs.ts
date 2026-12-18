import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import type { CrsItem, NewDataItem } from "@ogw_front/stores/data";
import type { LegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { z } from "zod";

// Only what a CRS selector shows: the back may add other fields
type CrsEntry = CRS;

const LINE_DIMENSION = 1;

// Its default CRS is 1D when it has no 2D or 3D CRS, like a well known by its measured depths:
// No geographic CRS describes it
function hasOnly1dCrs(dataItem: Partial<Pick<CrsItem, "default_crs">> | undefined): boolean {
  return dataItem?.default_crs?.dimension === LINE_DIMENSION;
}

// The CRS the data is shown in: the one chosen in its CRS list, else its default one
function displayedCrs(
  dataItem: Partial<Pick<CrsItem, "default_crs" | "displayed_crs">>,
): DefaultCRS | undefined {
  return dataItem.displayed_crs ?? dataItem.default_crs;
}

// A stored CRS entry (favorites, history): unknown fields are dropped on read
const crsEntrySchema = z.object({
  authority: z.string(),
  code: z.string(),
  name: z.string(),
});

function formatCrs(crs: CRS | undefined): string {
  return crs ? `${crs.authority}:${crs.code} — ${crs.name}` : "None";
}

// Code alone, for narrow places: the full name goes in a tooltip
function formatCrsCode(crs: CRS | undefined): string {
  return crs ? `${crs.authority}:${crs.code}` : "None";
}

// The name is only a label: two CRS are the same when their authority code is
function sameCrs(left: CRS | undefined, right: CRS | undefined): boolean {
  return (
    left !== undefined &&
    right !== undefined &&
    left.authority === right.authority &&
    left.code === right.code
  );
}

// Same CRS, or both still in local coordinates
function sameCrsState(left: CRS | undefined, right: CRS | undefined): boolean {
  return (left === undefined && right === undefined) || sameCrs(left, right);
}

// The CRS of the oldest georeferenced data: the project CRS of a project saved before it was stored
function oldestCrs(
  items:
    | readonly Pick<CrsItem, "crs" | "created_at">[]
    | readonly (LegacyDataId<NewDataItem> | NewDataItem)[],
): CRS | undefined {
  return items
    .filter((item) => item.crs !== undefined)
    .toSorted((left, right) => (left.created_at ?? "").localeCompare(right.created_at ?? ""))[0]
    ?.crs;
}

export type { CrsEntry };
export {
  crsEntrySchema,
  displayedCrs,
  formatCrs,
  formatCrsCode,
  hasOnly1dCrs,
  oldestCrs,
  sameCrs,
  sameCrsState,
};
