import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshEdgesColor } from "@ogw_internal/stores/data_style/light/mesh/edges/color";

vi.setConfig({ testTimeout: 10_000 });

const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const CURVE = "curve";

describe("light mesh edges color", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore().clear();
  });

  test("a surface's edges color colors its light edges", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    const setEdgesColor = vi.spyOn(useHybridViewerStore(), "setEdgesColor").mockReturnValue();

    useLightMeshEdgesColor().setLightMeshEdgesColor(SURFACE_MESH, RED);

    expect(setEdgesColor.mock.calls).toStrictEqual([[SURFACE_MESH, RED]]);
  });

  test("a curve's edges color colors the whole light actor", async () => {
    await useDataStyleState().mutateStyle(CURVE, { points: {}, edges: {} });
    const setMeshColor = vi.spyOn(useHybridViewerStore(), "setMeshColor").mockReturnValue();

    useLightMeshEdgesColor().setLightMeshEdgesColor(CURVE, RED);

    expect(setMeshColor.mock.calls).toStrictEqual([[CURVE, RED]]);
  });
});
