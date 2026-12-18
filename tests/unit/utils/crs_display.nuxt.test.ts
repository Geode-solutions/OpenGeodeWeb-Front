// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";
import { applyCrsPoints } from "@ogw_front/utils/crs_display";
import { createHybridPart } from "@ogw_internal/stores/hybrid_viewer/entry_build";

vi.setConfig({ testTimeout: 10_000 });

// A piece written in its native 1D points (padded with zeros), with a 3D and a 2D CRS beside them
const NATIVE_POINTS = "0 0 0 100 0 0";
const TRAJECTORY = "0 0 0 10 0 -100";
const MAP = "5 6 7 8";
const PIECE = `<?xml version="1.0"?>
<VTKFile type="PolyData" version="0.1" byte_order="LittleEndian">
  <PolyData>
    <Piece NumberOfPoints="2" NumberOfLines="1">
      <PointData>
        <DataArray type="Float64" Name="CRS3D_position_3D" NumberOfComponents="3" format="ascii">${TRAJECTORY}</DataArray>
        <DataArray type="Float64" Name="CRS2D_map" NumberOfComponents="2" format="ascii">${MAP}</DataArray>
      </PointData>
      <Points>
        <DataArray type="Float64" NumberOfComponents="3" format="ascii">${NATIVE_POINTS}</DataArray>
      </Points>
      <Lines>
        <DataArray type="Int64" Name="connectivity" format="ascii">0 1</DataArray>
        <DataArray type="Int64" Name="offsets" format="ascii">2</DataArray>
      </Lines>
    </Piece>
  </PolyData>
</VTKFile>`;

// The parsed geometry is shared by part: each test has its own
function partPolydata(partId: string): ReturnType<typeof createHybridPart>["polydata"] {
  return createHybridPart(partId, Buffer.from(PIECE).toString("base64"), OPAQUE_WHITE, true)
    .polydata;
}

function pointsOf(polydata: ReturnType<typeof partPolydata>): string {
  return [...polydata.getPoints().getData()].join(" ");
}

describe("applyCrsPoints()", () => {
  test("shows the points of a CRS of any dimension, on the axes of the scene", () => {
    const polydata = partPolydata("crs");
    applyCrsPoints(polydata, { name: "position_3D", dimension: 3 });

    expect(pointsOf(polydata)).toBe(TRAJECTORY);

    applyCrsPoints(polydata, { name: "map", dimension: 2 });

    expect(pointsOf(polydata)).toBe("5 6 0 7 8 0");
  });

  test("shows the native points again for the CRS they are in", () => {
    const polydata = partPolydata("native");
    applyCrsPoints(polydata, { name: "position_3D", dimension: 3 });
    applyCrsPoints(polydata, { name: "points", dimension: 1 });

    expect(pointsOf(polydata)).toBe(NATIVE_POINTS);
  });
});
