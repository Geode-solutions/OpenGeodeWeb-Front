import type { ModelComponentInput, NewDataItem } from "@ogw_front/stores/data";

const MODEL_ID = "model-1";
const MESH_ID = "mesh-1";
const SURFACE = "00000000-0000-0000-0000-00000000000a";
const LINE = "00000000-0000-0000-0000-00000000000b";
const BLOCK = "00000000-0000-0000-0000-00000000000c";

function component(geodeId: string, type: string, blockId: number): ModelComponentInput {
  return { geode_id: geodeId, name: geodeId, type, block_id: blockId, is_active: true };
}

const model: NewDataItem = {
  data_id: MODEL_ID,
  geode_id: "00000000-0000-0000-0000-000000000001",
  name: "cube",
  viewer_object_type: "model",
  geode_object_type: "BRep",
  binary_light_viewable: "box",
  mesh_components: [
    component(SURFACE, "Surface", 1),
    component(LINE, "Line", 2),
    component(BLOCK, "Block", 3),
  ],
};

const mesh: NewDataItem = {
  data_id: MESH_ID,
  geode_id: "00000000-0000-0000-0000-000000000002",
  name: "surface",
  viewer_object_type: "mesh",
  geode_object_type: "TriangulatedSurface3D",
  binary_light_viewable: "box",
};

// The detail answered by the back for the model: no entry for the block, which has no mesh
const modelDetail = {
  mesh_components: [
    { geode_id: SURFACE, binary_light_viewable: "surface light" },
    { geode_id: LINE, binary_light_viewable: "line light" },
  ],
};

export { BLOCK, LINE, MESH_ID, MODEL_ID, SURFACE, mesh, model, modelDetail };
