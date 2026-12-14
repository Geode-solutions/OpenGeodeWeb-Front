// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  BLOCK_BLOCK_ID,
  BLOCK_ID,
  IMPLICIT_MAX,
  IMPLICIT_MIN,
  SURFACE_BLOCK_ID,
  SURFACE_ID,
  modelItemPayload,
  setupBackAndViewerMocks,
} from "@ogw_tests/unit/helpers/implicit_model_import";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { IMPLICIT_ATTRIBUTE_NAME } from "@ogw_front/utils/implicit_model";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { importItem } from "@ogw_front/utils/import_item";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const viewerSchemas = viewer_schemas.opengeodeweb_viewer;

describe("implicit model default attribute style on import", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
  });

  test("activates geode_implicit_attribute with implicit colormap on ImplicitStructuralModel blocks", async () => {
    const modelId = "implicit-structural-model";
    const { viewerRequest } = setupBackAndViewerMocks({ [BLOCK_ID]: [IMPLICIT_ATTRIBUTE_NAME] });
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(modelItemPayload(modelId, "ImplicitStructuralModel", true));

    expect(dataStyleStore.modelBlockRemoteActiveColoring(modelId, BLOCK_ID)).toBe("vertex");
    expect(dataStyleStore.modelBlocksRemoteVertexAttributeName(modelId, BLOCK_ID)).toBe(
      IMPLICIT_ATTRIBUTE_NAME,
    );
    expect(dataStyleStore.modelBlocksRemoteVertexAttributeColorMap(modelId, BLOCK_ID)).toBe(
      "implicit",
    );
    expect(dataStyleStore.modelBlocksRemoteVertexAttributeRange(modelId, BLOCK_ID)).toStrictEqual([
      IMPLICIT_MIN,
      IMPLICIT_MAX,
    ]);
    // oxlint-disable-next-line vitest/max-expects -- verifying surface coloring and viewer payload alongside block style.
    expect(dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, SURFACE_ID)).toBe("constant");
    // oxlint-disable-next-line vitest/max-expects -- verifying surface coloring and viewer payload alongside block style.
    expect(viewerRequest).toHaveBeenCalledWith({
      schema: viewerSchemas.model.blocks.attribute.vertex.attribute,
      params: {
        viewer_id: "viewer_1",
        id: modelId,
        block_ids: [BLOCK_BLOCK_ID],
        name: IMPLICIT_ATTRIBUTE_NAME,
        item: 0,
        points: [...getRGBPointsFromPreset("implicit")],
        minimum: IMPLICIT_MIN,
        maximum: IMPLICIT_MAX,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      },
    });
  });

  test("activates geode_implicit_attribute with implicit colormap on ImplicitCrossSection surfaces", async () => {
    const modelId = "implicit-cross-section";
    const { viewerRequest } = setupBackAndViewerMocks({
      [SURFACE_ID]: [IMPLICIT_ATTRIBUTE_NAME],
    });
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(modelItemPayload(modelId, "ImplicitCrossSection", false));

    expect(dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, SURFACE_ID)).toBe("vertex");
    expect(dataStyleStore.modelSurfacesRemoteVertexAttributeName(modelId, SURFACE_ID)).toBe(
      IMPLICIT_ATTRIBUTE_NAME,
    );
    expect(dataStyleStore.modelSurfacesRemoteVertexAttributeColorMap(modelId, SURFACE_ID)).toBe(
      "implicit",
    );
    expect(
      dataStyleStore.modelSurfacesRemoteVertexAttributeRange(modelId, SURFACE_ID),
    ).toStrictEqual([IMPLICIT_MIN, IMPLICIT_MAX]);
    expect(viewerRequest).toHaveBeenCalledWith({
      schema: viewerSchemas.model.surfaces.attribute.vertex.attribute,
      params: {
        viewer_id: "viewer_1",
        id: modelId,
        block_ids: [SURFACE_BLOCK_ID],
        name: IMPLICIT_ATTRIBUTE_NAME,
        item: 0,
        points: [...getRGBPointsFromPreset("implicit")],
        minimum: IMPLICIT_MIN,
        maximum: IMPLICIT_MAX,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      },
    });
  });

  test("keeps constant coloring when an implicit model has no geode_implicit_attribute", async () => {
    const modelId = "implicit-without-attribute";
    setupBackAndViewerMocks({ [SURFACE_ID]: ["unique vertices"] });
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(modelItemPayload(modelId, "ImplicitCrossSection", false));

    expect(dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, SURFACE_ID)).toBe("constant");
    expect(
      dataStyleStore.modelSurfacesRemoteVertexAttributeName(modelId, SURFACE_ID),
    ).toBeUndefined();
  });

  test("keeps constant coloring on non-implicit models even if they carry geode_implicit_attribute", async () => {
    const modelId = "explicit-brep";
    const { backRequest } = setupBackAndViewerMocks({ [BLOCK_ID]: [IMPLICIT_ATTRIBUTE_NAME] });
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(modelItemPayload(modelId, "BRep", true));

    expect(dataStyleStore.modelBlockRemoteActiveColoring(modelId, BLOCK_ID)).toBe("constant");
    expect(backRequest).not.toHaveBeenCalled();
  });
});
