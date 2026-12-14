// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";
import { createHybridPart } from "@ogw_internal/stores/hybrid_viewer/entry_build";

vi.setConfig({ testTimeout: 10_000 });

// A well piece: native 1D points (abscissa padded with zeros), its trajectory in a 3D CRS
const NATIVE_POINTS = "0 0 0 100 0 0";
const TRAJECTORY = "0 0 0 10 0 -100";
const WELL_PIECE = `<?xml version="1.0"?>
<VTKFile type="PolyData" version="0.1" byte_order="LittleEndian">
  <PolyData>
    <Piece NumberOfPoints="2" NumberOfLines="1">
      <PointData>
        <DataArray type="Float64" Name="CRS3D_position_3D" NumberOfComponents="3" format="ascii">${TRAJECTORY}</DataArray>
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

function pointsOf(crsName?: string): string {
  const part = createHybridPart(
    Buffer.from(WELL_PIECE).toString("base64"),
    OPAQUE_WHITE,
    true,
    crsName,
  );
  return [...part.polydata.getPoints().getData()].join(" ");
}

describe("hybrid part of a wire or a well", () => {
  test("is drawn on the points of its displayed CRS", () => {
    expect(pointsOf("position_3D")).toBe(TRAJECTORY);
  });

  test("keeps its points without a displayed CRS", () => {
    expect(pointsOf()).toBe(NATIVE_POINTS);
  });
});
