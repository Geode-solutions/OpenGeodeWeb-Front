import { MESH_ID, MODEL_ID, SURFACE, mesh, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useMeshEdgesWidthStyle } from "@ogw_internal/stores/data_style/mesh/edges/width";
import { useMeshPointsColorStyle } from "@ogw_internal/stores/data_style/mesh/points/color";
import { useMeshPointsSizeStyle } from "@ogw_internal/stores/data_style/mesh/points/size";
import { useMeshPolygonsColorStyle } from "@ogw_internal/stores/data_style/mesh/polygons/color";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const POINT_SIZE = 4;
const LINE_WIDTH = 3;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const POINT_SET = "point-set";

describe("style changes reach the light view", () => {
  setupActivePinia();

  let viewerResponse: unknown = {};

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore().clear();
    await useDataStore().addItem(model);
    await useDataStore().addComponents(model);
    await useDataStore().addItem(mesh);
    viewerResponse = {};
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.(viewerResponse);
    });
  });

  test("a constant color of components recolors their light parts", async () => {
    const setComponentsColor = vi
      .spyOn(useHybridViewerStore(), "setComponentsColor")
      .mockReturnValue();
    viewerResponse = { colors: [] };

    await useModelCommonStyle().setModelTypeColor(
      MODEL_ID,
      [SURFACE],
      RED,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.color,
    );

    expect(setComponentsColor.mock.calls).toStrictEqual([[MODEL_ID, [SURFACE], RED]]);
  });

  test("random colors recolor each component with its own color", async () => {
    const setComponentsColor = vi
      .spyOn(useHybridViewerStore(), "setComponentsColor")
      .mockReturnValue();
    viewerResponse = { colors: [{ geode_id: SURFACE, color: GREEN }] };

    await useModelCommonStyle().setModelTypeColor(
      MODEL_ID,
      [SURFACE],
      undefined,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.color,
      "random",
    );

    expect(setComponentsColor.mock.calls).toStrictEqual([[MODEL_ID, [SURFACE], GREEN]]);
  });

  test("a polygons color and opacity restyle the mesh's light actor", async () => {
    const setMeshStyle = vi.spyOn(useHybridViewerStore(), "setMeshStyle").mockReturnValue();
    const polygonsStyle = useMeshPolygonsColorStyle();

    await polygonsStyle.setMeshPolygonsColor(MESH_ID, RED);
    await polygonsStyle.setMeshPolygonsOpacity(MESH_ID, HALF);

    expect(setMeshStyle.mock.calls).toStrictEqual([
      [MESH_ID, { color: RED }],
      [MESH_ID, { opacity: HALF }],
    ]);
  });

  test("a points size and an edges width restyle the mesh's light actor", async () => {
    const setMeshStyle = vi.spyOn(useHybridViewerStore(), "setMeshStyle").mockReturnValue();

    await useMeshPointsSizeStyle().setMeshPointsSize(MESH_ID, POINT_SIZE);
    await useMeshEdgesWidthStyle().setMeshEdgesWidth(MESH_ID, LINE_WIDTH);

    expect(setMeshStyle.mock.calls).toStrictEqual([
      [MESH_ID, { pointSize: POINT_SIZE }],
      [MESH_ID, { lineWidth: LINE_WIDTH }],
    ]);
  });

  test("a points color leaves a surface's light actor alone", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    const setMeshStyle = vi.spyOn(useHybridViewerStore(), "setMeshStyle").mockReturnValue();

    await useMeshPointsColorStyle().setMeshPointsColor(SURFACE_MESH, RED);

    expect(setMeshStyle).not.toHaveBeenCalled();
  });

  test("a points color restyles a point set's light actor", async () => {
    await useDataStyleState().mutateStyle(POINT_SET, { points: {} });
    const setMeshStyle = vi.spyOn(useHybridViewerStore(), "setMeshStyle").mockReturnValue();

    await useMeshPointsColorStyle().setMeshPointsColor(POINT_SET, RED);

    expect(setMeshStyle.mock.calls).toStrictEqual([[POINT_SET, { color: RED }]]);
  });
});
