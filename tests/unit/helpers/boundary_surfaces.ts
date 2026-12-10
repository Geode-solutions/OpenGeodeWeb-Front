// Local imports
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelComponentInput } from "@ogw_internal/stores/data/model/types";
import type { importItem } from "@ogw_front/utils/import_item";
import { setupBackAndViewerMocks } from "@ogw_tests/unit/helpers/implicit_model_import";
import { useDataStore } from "@ogw_front/stores/data";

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
function setupBoundarySurfacesMocks(): ReturnType<typeof setupBackAndViewerMocks> {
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

export {
  FREE,
  INNER,
  OUTER_0,
  OUTER_1,
  OUTER_VIEWER_IDS,
  setupBoundarySurfacesMocks,
  twoBlocksModel,
};
