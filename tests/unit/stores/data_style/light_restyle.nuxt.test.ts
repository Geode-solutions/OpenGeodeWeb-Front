import { MESH_ID, MODEL_ID, SURFACE, mesh, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteMeshCellsTexturesStyle } from "@ogw_internal/stores/data_style/remote/mesh/cells/textures";
import { useRemoteMeshPolygonsPolygonAttributeStyle } from "@ogw_internal/stores/data_style/remote/mesh/polygons/polygon";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelSurfacesVertexAttribute } from "@ogw_internal/stores/data_style/remote/model/surfaces/vertex";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };
const ATTRIBUTE = {
  name: "pressure",
  item: 0,
  minimum: 0,
  maximum: 1,
  colorMap: "batlow",
  no_data_color: BLUE,
};

describe("style changes no light setter follows restyle the light view", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
    await useDataStore().addItem(mesh);
    await useDataStore().addItem(model);
    await useDataStore().addComponents(model);
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.({ colors: [] });
    });
  });

  test("a mesh colored by an attribute restyles its light entry once", async () => {
    const restyleItem = vi.spyOn(useHybridViewerStore("viewer_1"), "restyleItem").mockReturnValue();

    await useRemoteMeshPolygonsPolygonAttributeStyle(
      "viewer_1",
    ).setMeshPolygonsRemotePolygonAttribute(MESH_ID, ATTRIBUTE);

    expect(restyleItem.mock.calls).toStrictEqual([[MESH_ID]]);
  });

  test("textures restyle the mesh's light entry, drawn in its constant color", async () => {
    const restyleItem = vi.spyOn(useHybridViewerStore("viewer_1"), "restyleItem").mockReturnValue();

    await useRemoteMeshCellsTexturesStyle("viewer_1").setMeshCellsRemoteTextures(MESH_ID, []);

    expect(restyleItem.mock.calls).toStrictEqual([[MESH_ID]]);
  });

  test("components colored by an attribute restyle the model's light entry once", async () => {
    const restyleItem = vi.spyOn(useHybridViewerStore("viewer_1"), "restyleItem").mockReturnValue();

    await useRemoteModelSurfacesVertexAttribute("viewer_1").setModelSurfacesRemoteVertexAttribute(
      MODEL_ID,
      [SURFACE],
      ATTRIBUTE,
    );

    expect(restyleItem.mock.calls).toStrictEqual([[MODEL_ID]]);
  });

  test("components back to a constant coloring with no color restyle the model's light entry", async () => {
    const restyleItem = vi.spyOn(useHybridViewerStore("viewer_1"), "restyleItem").mockReturnValue();

    await useRemoteModelCommonStyle("viewer_1").setModelTypeRemoteColor(
      MODEL_ID,
      [SURFACE],
      undefined,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.color,
    );

    expect(restyleItem.mock.calls).toStrictEqual([[MODEL_ID]]);
  });

  test("a loaded project restyles every light entry", async () => {
    const restyleItems = vi
      .spyOn(useHybridViewerStore("viewer_1"), "restyleItems")
      .mockReturnValue();

    await useDataStyleStore("viewer_1").importStores({
      styles: {},
      componentStyles: {},
      modelComponentTypeStyles: {},
    });

    expect(restyleItems.mock.calls).toStrictEqual([[]]);
  });
});
