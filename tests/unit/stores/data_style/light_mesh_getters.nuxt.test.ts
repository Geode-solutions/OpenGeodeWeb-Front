import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshCellsColor } from "@ogw_internal/stores/data_style/light/mesh/cells/color";
import { useLightMeshCellsOpacity } from "@ogw_internal/stores/data_style/light/mesh/cells/opacity";
import { useLightMeshCellsVisibility } from "@ogw_internal/stores/data_style/light/mesh/cells/visibility";
import { useLightMeshPolygonsColor } from "@ogw_internal/stores/data_style/light/mesh/polygons/color";
import { useLightMeshPolygonsOpacity } from "@ogw_internal/stores/data_style/light/mesh/polygons/opacity";
import { useLightMeshPolygonsVisibility } from "@ogw_internal/stores/data_style/light/mesh/polygons/visibility";
import { useLightMeshPolyhedraColor } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/color";
import { useLightMeshPolyhedraOpacity } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/opacity";
import { useLightMeshPolyhedraVisibility } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/visibility";

vi.setConfig({ testTimeout: 10_000 });

const RED_RGB = { red: RGB_MAX, green: 0, blue: 0 };
const OPACITY = 0.4;
const MESH = "mesh";

describe("light mesh element getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore().clear();
  });

  test("the light cells color is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshCellsColor().lightMeshCellsColor(MESH)).toStrictEqual(RED_RGB);
  });

  test("the light cells opacity is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshCellsOpacity().lightMeshCellsOpacity(MESH)).toBe(OPACITY);
  });

  test("the light cells visibility is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshCellsVisibility().lightMeshCellsVisibility(MESH)).toBe(false);
  });

  test("the light polygons color is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshPolygonsColor().lightMeshPolygonsColor(MESH)).toStrictEqual(RED_RGB);
  });

  test("the light polygons opacity is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshPolygonsOpacity().lightMeshPolygonsOpacity(MESH)).toBe(OPACITY);
  });

  test("the light polygons visibility is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshPolygonsVisibility().lightMeshPolygonsVisibility(MESH)).toBe(false);
  });

  test("the light polyhedra color is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshPolyhedraColor().lightMeshPolyhedraColor(MESH)).toStrictEqual(RED_RGB);
  });

  test("the light polyhedra opacity is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshPolyhedraOpacity().lightMeshPolyhedraOpacity(MESH)).toBe(OPACITY);
  });

  test("the light polyhedra visibility is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshPolyhedraVisibility().lightMeshPolyhedraVisibility(MESH)).toBe(false);
  });
});
