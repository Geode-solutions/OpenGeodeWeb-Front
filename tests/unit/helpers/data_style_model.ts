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

const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";

const BLOCK_ID = "00000000-0000-0000-0000-000000000010";

const SURFACE_ID = "00000000-0000-0000-0000-000000000020";

const BLOCK_VIEWER_ID = 2;

const SURFACE_VIEWER_ID = 1;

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
      viewer_id: SURFACE_VIEWER_ID,
      is_active: true,
    },
  ];
  if (withBlocks) {
    meshComponents.push({
      geode_id: BLOCK_ID,
      name: "Block 0",
      type: "Block",
      viewer_id: BLOCK_VIEWER_ID,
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
  const hybridViewerStore = useHybridViewerStore();
  const viewerStore = useViewerStore();

  const backRequest = vi.fn<BackRequestFn>(({ schema, params }) => {
    if (schema.$id === backSchemas.model_component_vertex_attribute_names.$id) {
      const componentId = params?.component_ids?.[0] ?? "";
      const names = attributesByComponentId[componentId] ?? [];
      return {
        attributes: names.map((attributeName) => ({
          attribute_name: attributeName,
          attribute_id: attributeName,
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
  dataStore.addComponentRelations =
    mockAs<typeof dataStore.addComponentRelations>(resolveNothing());
  dataStore.addPhysicalProperties =
    mockAs<typeof dataStore.addPhysicalProperties>(resolveNothing());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(resolveNothing());

  return { backRequest, viewerRequest };
}

async function addModel(modelId: string, componentTypes: string[]): Promise<void> {
  const dataStore = useDataStore();
  await dataStore.addItem({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    name: modelId,
    viewer_object_type: "model",
    geode_object_type: "BRep",
  });
  await dataStore.addComponents({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    viewer_object_type: "model",
    geode_object_type: "BRep",
    mesh_components: componentTypes.map((type, index) => ({
      geode_id: `${type}_${index}`,
      name: `${type} ${index}`,
      type,
      viewer_id: index + 1,
      is_active: true,
    })),
    collection_components: [],
  });
}

export {
  BLOCK_ID,
  BLOCK_VIEWER_ID,
  IMPLICIT_MAX,
  IMPLICIT_MIN,
  SURFACE_ID,
  SURFACE_VIEWER_ID,
  addModel,
  modelItemPayload,
  setupBackAndViewerMocks,
};
