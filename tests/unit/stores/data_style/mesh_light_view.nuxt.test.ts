import { MESH_ID, mesh } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteMeshEdgesWidthStyle } from "@ogw_internal/stores/data_style/remote/mesh/edges/width";
import { useRemoteMeshPointsColorStyle } from "@ogw_internal/stores/data_style/remote/mesh/points/color";
import { useRemoteMeshPointsSizeStyle } from "@ogw_internal/stores/data_style/remote/mesh/points/size";
import { useRemoteMeshPolygonsColorStyle } from "@ogw_internal/stores/data_style/remote/mesh/polygons/color";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const POINT_SIZE = 4;
const LINE_WIDTH = 3;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const POINT_SET = "point-set";

describe("mesh style changes reach the light view", () => {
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

  test("a polygons color and opacity restyle the mesh's light actor", async () => {
    const setMeshColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setMeshColor")
      .mockReturnValue();
    const setOpacity = vi.spyOn(useHybridViewerStore("viewer_1"), "setOpacity").mockReturnValue();
    const polygonsStyle = useRemoteMeshPolygonsColorStyle("viewer_1");

    await polygonsStyle.setMeshPolygonsRemoteColor(MESH_ID, RED);
    await polygonsStyle.setMeshPolygonsRemoteOpacity(MESH_ID, HALF);

    expect(setMeshColor.mock.calls).toStrictEqual([[MESH_ID, RED]]);
    expect(setOpacity.mock.calls).toStrictEqual([[MESH_ID, HALF]]);
  });

  test("a points size and an edges width restyle the mesh's light actor", async () => {
    const setPointSize = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setPointSize")
      .mockReturnValue();
    const setLineWidth = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setLineWidth")
      .mockReturnValue();

    await useRemoteMeshPointsSizeStyle("viewer_1").setMeshPointsRemoteSize(MESH_ID, POINT_SIZE);
    await useRemoteMeshEdgesWidthStyle("viewer_1").setMeshEdgesRemoteWidth(MESH_ID, LINE_WIDTH);

    expect(setPointSize.mock.calls).toStrictEqual([[MESH_ID, POINT_SIZE]]);
    expect(setLineWidth.mock.calls).toStrictEqual([[MESH_ID, LINE_WIDTH]]);
  });

  test("a points color leaves a surface's light actor alone", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SURFACE_MESH, {
      points: {},
      edges: {},
      polygons: {},
    });
    const setMeshColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setMeshColor")
      .mockReturnValue();

    await useRemoteMeshPointsColorStyle("viewer_1").setMeshPointsRemoteColor(SURFACE_MESH, RED);

    expect(setMeshColor).not.toHaveBeenCalled();
  });

  test("a points color restyles a point set's light actor", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(POINT_SET, { points: {} });
    const setMeshColor = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setMeshColor")
      .mockReturnValue();

    await useRemoteMeshPointsColorStyle("viewer_1").setMeshPointsRemoteColor(POINT_SET, RED);

    expect(setMeshColor.mock.calls).toStrictEqual([[POINT_SET, RED]]);
  });
});
