// Third party imports
import { type Mock, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { importItem } from "@ogw_front/utils/import_item";
import { mockAs } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";
const BLOCK_ID = "00000000-0000-0000-0000-000000000010";
const SURFACE_ID = "00000000-0000-0000-0000-000000000020";
const BLOCK_BLOCK_ID = 2;
const SURFACE_BLOCK_ID = 1;
const IMPLICIT_MIN = -11.5;
const IMPLICIT_MAX = 6.75;
const backSchemas = back_schemas.opengeodeweb_back;

function modelItemPayload(
  dataId: string,
  geodeObjectType: GeodeObjectType,
  withBlocks: boolean,
): Parameters<typeof importItem>[0] {
  const meshComponents = [
    {
      geode_id: SURFACE_ID,
      name: "Surface 0",
      type: "Surface",
      block_id: SURFACE_BLOCK_ID,
      is_active: true,
    },
  ];
  if (withBlocks) {
    meshComponents.push({
      geode_id: BLOCK_ID,
      name: "Block 0",
      type: "Block",
      block_id: BLOCK_BLOCK_ID,
      is_active: true,
    });
  }
  return {
    id: dataId,
    geode_id: MODEL_GEODE_ID,
    name: dataId,
    viewer_object_type: "model",
    geode_object_type: geodeObjectType,
    is_viewable: true,
    mesh_components: meshComponents,
    collection_components: [],
  };
}

type BackRequestFn = (args: {
  schema: { $id: string };
  params?: { component_ids?: string[] };
}) => unknown;
type ViewerRequestFn = (args: unknown) => Promise<unknown>;

function resolveNothing(): Mock<() => Promise<undefined>> {
  return vi.fn<() => Promise<undefined>>().mockResolvedValue(undefined);
}

function setupBackAndViewerMocks(attributesByComponentId: Record<string, string[]>): {
  backRequest: Mock<BackRequestFn>;
  viewerRequest: Mock<ViewerRequestFn>;
} {
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  const viewerStore = useViewerStore();
  // Viewer 1 is shown, without asking the viewer
  useViewersStore().$patch((state) => {
    state.viewers = [{ id: "viewer_1", name: "Viewer 1", view_id: "view_1" }];
    state.contents = { viewer_1: [] };
  });

  const backRequest = vi.fn<BackRequestFn>(({ schema, params }) => {
    if (schema.$id === backSchemas.model_component_vertex_attribute_names.$id) {
      const componentId = params?.component_ids?.[0] ?? "";
      const names = attributesByComponentId[componentId] ?? [];
      return {
        attributes: names.map((attribute_name) => ({
          attribute_name,
          attribute_id: attribute_name,
          nb_items: 1,
          time_steps: [],
        })),
      };
    }
    if (schema.$id === backSchemas.model_component_vertex_attribute_range.$id) {
      return { min_values: [IMPLICIT_MIN], max_values: [IMPLICIT_MAX], no_data: false };
    }
    return {};
  });
  const viewerRequest = vi.fn<ViewerRequestFn>().mockResolvedValue({});

  backStore.request = mockAs<typeof backStore.request>(backRequest);
  viewerStore.request = mockAs<typeof viewerStore.request>(viewerRequest);
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(resolveNothing());
  dataStore.isRegistered = mockAs<typeof dataStore.isRegistered>(
    vi.fn<() => boolean>().mockReturnValue(true),
  );
  dataStore.addComponentRelations =
    mockAs<typeof dataStore.addComponentRelations>(resolveNothing());
  dataStore.addPhysicalProperties =
    mockAs<typeof dataStore.addPhysicalProperties>(resolveNothing());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(resolveNothing());
  // The refine of the light view asks the back for the light viewable: not what these tests look at
  hybridViewerStore.refineItem = mockAs<typeof hybridViewerStore.refineItem>(resolveNothing());

  return { backRequest, viewerRequest };
}

export {
  BLOCK_BLOCK_ID,
  BLOCK_ID,
  IMPLICIT_MAX,
  IMPLICIT_MIN,
  SURFACE_ID,
  SURFACE_BLOCK_ID,
  modelItemPayload,
  setupBackAndViewerMocks,
};
