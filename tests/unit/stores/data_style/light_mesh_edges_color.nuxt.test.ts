import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshEdgesColor } from "@ogw_internal/stores/data_style/light/mesh/edges/color";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

vi.setConfig({ testTimeout: 10_000 });

const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const RED_RGB = { red: RGB_MAX, green: 0, blue: 0 };
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const CURVE = "curve";

describe("light mesh edges color", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("a surface's edges color colors its light edges", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SURFACE_MESH, {
      points: {},
      edges: {},
      polygons: {},
    });
    const setEdgesColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setEdgesColor")
      .mockReturnValue();

    useLightMeshEdgesColor("viewer_1").setMeshEdgesLightColor(SURFACE_MESH, RED);

    expect(setEdgesColor.mock.calls).toStrictEqual([[SURFACE_MESH, RED]]);
  });

  test("a curve's edges color colors the whole light actor", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(CURVE, { points: {}, edges: {} });
    const setMeshColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setMeshColor")
      .mockReturnValue();

    useLightMeshEdgesColor("viewer_1").setMeshEdgesLightColor(CURVE, RED);

    expect(setMeshColor.mock.calls).toStrictEqual([[CURVE, RED]]);
  });

  test("a surface's light edges color is the color of the edges drawn over it", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SURFACE_MESH, {
      points: {},
      edges: {},
      polygons: {},
    });
    vi.spyOn(useHybridViewerStore("viewer_1"), "edgesColor").mockReturnValue(RED_RGB);

    expect(useLightMeshEdgesColor("viewer_1").meshEdgesLightColor(SURFACE_MESH)).toStrictEqual(
      RED_RGB,
    );
  });

  test("a curve's light edges color is the color of its whole light actor", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(CURVE, { points: {}, edges: {} });
    vi.spyOn(useHybridViewerStore("viewer_1"), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshEdgesColor("viewer_1").meshEdgesLightColor(CURVE)).toStrictEqual(RED_RGB);
  });
});
