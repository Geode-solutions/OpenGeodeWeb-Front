import type { DataItem } from "@ogw_internal/database/tables/data";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";

const CRS_3D_DIMENSION = 3;
// A wire and a well both hold native 1D points: their 3D position lives in a 3D CRS
const WIRE_TYPES: ReadonlySet<GeodeObjectType> = new Set(["Wire", "Well"]);

function isWireType(geodeObjectType: GeodeObjectType | undefined): boolean {
  return geodeObjectType !== undefined && WIRE_TYPES.has(geodeObjectType);
}

// A wire or a well without 3D CRS is only known by its 1D coordinates: it has no CRS to change
function isLocalWire(
  dataItem: Partial<Pick<DataItem, "geode_object_type" | "default_crs">> | undefined,
): boolean {
  return (
    isWireType(dataItem?.geode_object_type) && dataItem?.default_crs?.dimension !== CRS_3D_DIMENSION
  );
}

// The 3D CRS a wire or a well is drawn in, if its default CRS is one
function wireDisplayedCrsName(
  dataItem: Pick<DataItem, "geode_object_type" | "default_crs"> | undefined,
): string | undefined {
  if (!isWireType(dataItem?.geode_object_type) || isLocalWire(dataItem)) {
    return undefined;
  }
  return dataItem?.default_crs?.name;
}

// The point data array holding the points of a 3D CRS, as the viewables write it
function crsPointsArrayName(crsName: string): string {
  return `CRS3D_${crsName}`;
}

export { crsPointsArrayName, isLocalWire, wireDisplayedCrsName };
