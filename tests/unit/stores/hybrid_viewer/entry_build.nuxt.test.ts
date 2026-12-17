// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { applyCrsPoints, createHybridPart } from "@ogw_internal/stores/hybrid_viewer/entry_build";
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";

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

// The parsed geometry is shared by part: each test has its own
function pointsOf(partId: string, crsName: string): string {
  const { polydata } = createHybridPart(
    partId,
    Buffer.from(WELL_PIECE).toString("base64"),
    OPAQUE_WHITE,
    true,
  );
  applyCrsPoints(polydata, crsName);
  return [...polydata.getPoints().getData()].join(" ");
}

describe("hybrid part of a wire or a well", () => {
  test("is drawn on the points of its displayed CRS", () => {
    expect(pointsOf("with_crs", "position_3D")).toBe(TRAJECTORY);
  });

  test("keeps its points without the displayed CRS", () => {
    expect(pointsOf("without_crs", "missing")).toBe(NATIVE_POINTS);
  });
});
