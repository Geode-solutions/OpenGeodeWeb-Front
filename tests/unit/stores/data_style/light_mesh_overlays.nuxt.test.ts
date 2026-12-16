import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshEdgesVisibility } from "@ogw_internal/stores/data_style/light/mesh/edges/visibility";
import { useLightMeshPointsColor } from "@ogw_internal/stores/data_style/light/mesh/points/color";
import { useLightMeshPointsOpacity } from "@ogw_internal/stores/data_style/light/mesh/points/opacity";
import { useLightMeshPointsVisibility } from "@ogw_internal/stores/data_style/light/mesh/points/visibility";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const GRID = "grid";
const GRID_COLORED = "grid-colored";
const GRID_SEE_THROUGH = "grid-see-through";
const SURFACE_MESH = "surface-mesh";
const GRID_STYLE = { points: {}, edges: {}, cells: {}, polyhedra: {} };

describe("light points and edges of meshes", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("the points visibility of a grid shows its light points", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(GRID, GRID_STYLE);
    const setPointsVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setPointsVisibility")
      .mockReturnValue();

    useLightMeshPointsVisibility("viewer_1").setMeshPointsLightVisibility(GRID, true);

    expect(setPointsVisibility.mock.calls).toStrictEqual([[GRID, true]]);
  });

  test("the points color of a grid colors its light points", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(GRID_COLORED, GRID_STYLE);
    const setPointsColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setPointsColor")
      .mockReturnValue();

    useLightMeshPointsColor("viewer_1").setMeshPointsLightColor(GRID_COLORED, RED);

    expect(setPointsColor.mock.calls).toStrictEqual([[GRID_COLORED, RED]]);
  });

  test("the points opacity of a grid applies to its light points", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(GRID_SEE_THROUGH, GRID_STYLE);
    const setPointsOpacity = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setPointsOpacity")
      .mockReturnValue();

    useLightMeshPointsOpacity("viewer_1").setMeshPointsLightOpacity(GRID_SEE_THROUGH, HALF);

    expect(setPointsOpacity.mock.calls).toStrictEqual([[GRID_SEE_THROUGH, HALF]]);
  });

  test("the edges visibility of a surface shows its light edges", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SURFACE_MESH, {
      points: {},
      edges: {},
      polygons: {},
    });
    const setEdgesVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setEdgesVisibility")
      .mockReturnValue();

    useLightMeshEdgesVisibility("viewer_1").setMeshEdgesLightVisibility(SURFACE_MESH, true);

    expect(setEdgesVisibility.mock.calls).toStrictEqual([[SURFACE_MESH, true]]);
  });
});
