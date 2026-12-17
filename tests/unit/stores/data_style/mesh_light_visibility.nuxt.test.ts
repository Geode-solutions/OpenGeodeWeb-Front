import { MESH_ID, mesh } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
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
    await useDataStyleStore("viewer_1").clear();
    await useDataStore().addItem(mesh);
    viewerResponse = {};
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.(viewerResponse);
    });
  });

  test("hiding the polygons of a surface hides its light actor", async () => {
    const setVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setVisibility")
      .mockReturnValue();

    await useRemoteMeshPolygonsVisibilityStyle("viewer_1").setMeshPolygonsRemoteVisibility(
      MESH_ID,
      false,
    );

    expect(setVisibility.mock.calls).toStrictEqual([[MESH_ID, false]]);
  });

  test("hiding the points of a surface leaves its light actor alone", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SURFACE_MESH, {
      points: {},
      edges: {},
      polygons: {},
    });
    const setVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setVisibility")
      .mockReturnValue();
    viewerResponse = { id: SURFACE_MESH, visibility: false };

    await useRemoteMeshPointsVisibilityStyle("viewer_1").setMeshPointsRemoteVisibility(
      SURFACE_MESH,
      false,
    );

    expect(setVisibility).not.toHaveBeenCalled();
  });

  test("hiding the points of a point set hides its light actor", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(POINT_SET, { points: {} });
    const setVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setVisibility")
      .mockReturnValue();
    viewerResponse = { id: POINT_SET, visibility: false };

    await useRemoteMeshPointsVisibilityStyle("viewer_1").setMeshPointsRemoteVisibility(
      POINT_SET,
      false,
    );

    expect(setVisibility.mock.calls).toStrictEqual([[POINT_SET, false]]);
  });
});
