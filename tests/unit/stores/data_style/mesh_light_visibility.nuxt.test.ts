import { MESH_ID, mesh } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteMeshPointsVisibilityStyle } from "@ogw_internal/stores/data_style/remote/mesh/points/visibility";
import { useRemoteMeshPolygonsVisibilityStyle } from "@ogw_internal/stores/data_style/remote/mesh/polygons/visibility";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const POINT_SET = "point-set";

describe("mesh visibility changes reach the light view", () => {
  setupActivePinia();

  let viewerResponse: unknown = {};

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore().clear();
    await useDataStore().addItem(mesh);
    viewerResponse = {};
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.(viewerResponse);
    });
  });

  test("hiding the polygons of a surface hides its light actor", async () => {
    const setVisibility = vi.spyOn(useHybridViewerStore(), "setVisibility").mockReturnValue();

    await useRemoteMeshPolygonsVisibilityStyle().setMeshPolygonsVisibility(MESH_ID, false);

    expect(setVisibility.mock.calls).toStrictEqual([[MESH_ID, false]]);
  });

  test("hiding the points of a surface leaves its light actor alone", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    const setVisibility = vi.spyOn(useHybridViewerStore(), "setVisibility").mockReturnValue();
    viewerResponse = { id: SURFACE_MESH, visibility: false };

    await useRemoteMeshPointsVisibilityStyle().setMeshPointsVisibility(SURFACE_MESH, false);

    expect(setVisibility).not.toHaveBeenCalled();
  });

  test("hiding the points of a point set hides its light actor", async () => {
    await useDataStyleState().mutateStyle(POINT_SET, { points: {} });
    const setVisibility = vi.spyOn(useHybridViewerStore(), "setVisibility").mockReturnValue();
    viewerResponse = { id: POINT_SET, visibility: false };

    await useRemoteMeshPointsVisibilityStyle().setMeshPointsVisibility(POINT_SET, false);

    expect(setVisibility.mock.calls).toStrictEqual([[POINT_SET, false]]);
  });
});
