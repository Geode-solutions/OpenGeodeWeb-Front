// Third party imports
import { describe, expect, test, vi } from "vitest";
import path from "node:path";
import { readFileSync } from "node:fs";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

// Local imports
import { sharedPolydata } from "@ogw_internal/stores/hybrid_viewer/polydata_cache";
import { withoutStringArrays } from "@ogw_internal/stores/hybrid_viewer/string_arrays";

vi.setConfig({ testTimeout: 10_000 });

// CONSTANTS
const TRIANGLE_POINTS = 3;
const TRIANGLE_POLYGONS = 1;
// A triangle written by OpenGeode, with its coordinate system as a String array of its field data
const FIXTURE_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "data",
  "light_viewable_with_crs.vtp",
);

function fixture(): ArrayBuffer {
  const bytes = readFileSync(FIXTURE_PATH);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function parse(buffer: ArrayBuffer): void {
  vtkXMLPolyDataReader().parseAsArrayBuffer(buffer);
}

function text(buffer: ArrayBuffer): string {
  return new TextDecoder("windows-1252").decode(buffer);
}

describe("string arrays of a light viewable", () => {
  test("vtk.js cannot read the String array OpenGeode writes", () => {
    expect(() => {
      parse(fixture());
    }).toThrow(TypeError);
  });

  test("without them, vtk.js reads the geometry", () => {
    const cleaned = withoutStringArrays(fixture());

    expect(text(cleaned)).not.toContain('type="String"');
    expect(() => {
      parse(cleaned);
    }).not.toThrow();
  });

  test("the parts of a light viewable written by OpenGeode are drawn", () => {
    const polydata = sharedPolydata("crs-part", readFileSync(FIXTURE_PATH).toString("base64"));

    expect(polydata.getNumberOfPoints()).toBe(TRIANGLE_POINTS);
    expect(polydata.getPolys().getNumberOfCells()).toBe(TRIANGLE_POLYGONS);
  });

  test("the appended raw data is kept byte for byte", () => {
    const source = new Uint8Array(fixture());
    const cleaned = new Uint8Array(withoutStringArrays(fixture()));
    const appended = text(source.buffer).indexOf("<AppendedData");
    const cleanedAppended = text(cleaned.buffer).indexOf("<AppendedData");

    expect(cleaned.subarray(cleanedAppended)).toStrictEqual(source.subarray(appended));
  });

  test("a file without String array is left as it is", () => {
    const source = new TextEncoder().encode(
      '<VTKFile><DataArray type="Float64" Name="température" format="ascii">1</DataArray>' +
        '</VTKFile><AppendedData encoding="raw">_type="String"',
    ).buffer;

    expect(withoutStringArrays(source)).toBe(source);
  });

  test("only the String arrays are left out, other names kept as written", () => {
    const source = new TextEncoder().encode(
      '<DataArray type="String" Name="OpenGeode_active_CRS" format="ascii">67 0</DataArray>' +
        '<DataArray type="Float64" Name="température" format="ascii">1</DataArray>' +
        '<DataArray type="String" Name="empty" />',
    ).buffer;

    expect(new TextDecoder().decode(withoutStringArrays(source))).toBe(
      '<DataArray type="Float64" Name="température" format="ascii">1</DataArray>',
    );
  });
});
