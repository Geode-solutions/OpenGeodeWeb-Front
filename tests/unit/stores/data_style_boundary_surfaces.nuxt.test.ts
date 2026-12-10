// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelComponentInput } from "@ogw_internal/stores/data/model/types";
import { SURFACES_DEFAULT_COLOR } from "@ogw_front/utils/default_styles/constants";
import { importItem } from "@ogw_front/utils/import_item";
import { setupActivePinia } from "@ogw_tests/utils";
import { setupBackAndViewerMocks } from "@ogw_tests/unit/helpers/implicit_model_import";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const viewerSchemas = viewer_schemas.opengeodeweb_viewer;

const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";
const BLOCK_0 = "00000000-0000-0000-0000-000000000010";
const BLOCK_1 = "00000000-0000-0000-0000-000000000011";
// Items of the ModelBoundary collections
const OUTER_0 = "00000000-0000-0000-0000-000000000020";
const OUTER_1 = "00000000-0000-0000-0000-000000000021";
// Between both blocks, in no ModelBoundary
const INNER = "00000000-0000-0000-0000-000000000022";
// In another kind of collection only
const FREE = "00000000-0000-0000-0000-000000000023";
const MODEL_BOUNDARY_0 = "00000000-0000-0000-0000-000000000030";
const MODEL_BOUNDARY_1 = "00000000-0000-0000-0000-000000000031";
const FAULT = "00000000-0000-0000-0000-000000000032";
const OUTER_0_VIEWER_ID = 1;
const OUTER_1_VIEWER_ID = 2;
const INNER_VIEWER_ID = 3;
const FREE_VIEWER_ID = 4;
const BLOCK_0_VIEWER_ID = 5;
const BLOCK_1_VIEWER_ID = 6;
const OUTER_VIEWER_IDS = [OUTER_0_VIEWER_ID, OUTER_1_VIEWER_ID];
const BOUNDARY_SURFACES_OPACITY = 0.8;

function surface(geodeId: string, viewerId: number): ModelComponentInput {
  return {
    geode_id: geodeId,
    name: geodeId,
    type: "Surface",
    viewer_id: viewerId,
    is_active: true,
  };
}

function block(geodeId: string, viewerId: number, boundaries: string[]): ModelComponentInput {
  return {
    geode_id: geodeId,
    name: geodeId,
    type: "Block",
    viewer_id: viewerId,
    is_active: true,
    boundaries,
  };
}

function collection(geodeId: string, type: string, items: string[]): ModelComponentInput {
  return { geode_id: geodeId, name: geodeId, type, viewer_id: 0, is_active: true, items };
}

// The default style reads the ModelBoundary items from the stored relations, which the helper mocks
function setupMocks(): ReturnType<typeof setupBackAndViewerMocks> {
  const dataStore = useDataStore();
  const { addComponentRelations } = dataStore;
  const mocks = setupBackAndViewerMocks({});
  dataStore.addComponentRelations = addComponentRelations;
  return mocks;
}

function twoBlocksModel(
  dataId: string,
  geodeObjectType: GeodeObjectType,
): Parameters<typeof importItem>[0] {
  return {
    id: dataId,
    geode_id: MODEL_GEODE_ID,
    name: dataId,
    viewer_object_type: "model",
    geode_object_type: geodeObjectType,
    is_viewable: true,
    mesh_components: [
      surface(OUTER_0, OUTER_0_VIEWER_ID),
      surface(OUTER_1, OUTER_1_VIEWER_ID),
      surface(INNER, INNER_VIEWER_ID),
      surface(FREE, FREE_VIEWER_ID),
      block(BLOCK_0, BLOCK_0_VIEWER_ID, [OUTER_0, INNER]),
      block(BLOCK_1, BLOCK_1_VIEWER_ID, [OUTER_1, INNER, FREE]),
    ],
    collection_components: [
      collection(MODEL_BOUNDARY_0, "ModelBoundary", [OUTER_0]),
      collection(MODEL_BOUNDARY_1, "ModelBoundary", [OUTER_1]),
      collection(FAULT, "Fault", [FREE]),
    ],
  };
}

describe("boundary surfaces default style on import", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore().clear();
  });

  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "hides the boundary surfaces of an %s",
    async (geodeObjectType) => {
      const modelId = `implicit-${geodeObjectType}`;
      const { viewerRequest } = setupMocks();
      const dataStyleStore = useDataStyleStore();

      await importItem(twoBlocksModel(modelId, geodeObjectType));

      expect(dataStyleStore.modelSurfaceVisibility(modelId, OUTER_0)).toBe(false);
      expect(dataStyleStore.modelSurfaceVisibility(modelId, OUTER_1)).toBe(false);
      expect(dataStyleStore.modelSurfaceVisibility(modelId, INNER)).toBe(true);
      expect(dataStyleStore.modelSurfaceVisibility(modelId, FREE)).toBe(true);
      // oxlint-disable-next-line vitest/max-expects -- the viewer must hide them too.
      expect(viewerRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          schema: viewerSchemas.model.surfaces.visibility,
          params: { id: modelId, block_ids: OUTER_VIEWER_IDS, visibility: false },
        }),
        expect.anything(),
      );
    },
  );

  test("draws the boundary surfaces of a BRep at 0.8 opacity", async () => {
    const modelId = "brep";
    const { viewerRequest } = setupMocks();
    const dataStyleStore = useDataStyleStore();

    await importItem(twoBlocksModel(modelId, "BRep"));

    const translucent = { ...SURFACES_DEFAULT_COLOR, alpha: BOUNDARY_SURFACES_OPACITY };

    expect(dataStyleStore.modelSurfaceColor(modelId, OUTER_0)).toStrictEqual(translucent);
    expect(dataStyleStore.modelSurfaceColor(modelId, OUTER_1)).toStrictEqual(translucent);
    expect(dataStyleStore.modelSurfaceColor(modelId, INNER)).toStrictEqual(SURFACES_DEFAULT_COLOR);
    expect(dataStyleStore.modelSurfaceColor(modelId, FREE)).toStrictEqual(SURFACES_DEFAULT_COLOR);
    // oxlint-disable-next-line vitest/max-expects -- the boundary surfaces stay visible.
    expect(dataStyleStore.modelSurfaceVisibility(modelId, OUTER_0)).toBe(true);
    // oxlint-disable-next-line vitest/max-expects -- the viewer must draw them translucent too.
    expect(viewerRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        schema: viewerSchemas.model.surfaces.color,
        params: {
          id: modelId,
          block_ids: OUTER_VIEWER_IDS,
          color_mode: "constant",
          color: translucent,
        },
      }),
      expect.anything(),
    );
  });

  test("leaves the surfaces of other models alone", async () => {
    const modelId = "structural-model";
    setupMocks();
    const dataStyleStore = useDataStyleStore();

    await importItem(twoBlocksModel(modelId, "StructuralModel"));

    expect(dataStyleStore.modelSurfaceVisibility(modelId, OUTER_0)).toBe(true);
    expect(dataStyleStore.modelSurfaceColor(modelId, OUTER_0)).toStrictEqual(
      SURFACES_DEFAULT_COLOR,
    );
  });
});
