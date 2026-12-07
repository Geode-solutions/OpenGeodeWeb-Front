// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { IMPLICIT_ATTRIBUTE_NAME } from "@ogw_front/utils/implicit_model";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { importItem } from "@ogw_front/utils/import_item";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";
const BLOCK_ID = "00000000-0000-0000-0000-000000000010";
const SURFACE_ID = "00000000-0000-0000-0000-000000000020";
const BLOCK_VIEWER_ID = 2;
const SURFACE_VIEWER_ID = 1;
const IMPLICIT_MIN = -11.5;
const IMPLICIT_MAX = 6.75;
const backSchemas = back_schemas.opengeodeweb_back;
const viewerSchemas = viewer_schemas.opengeodeweb_viewer;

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
  dataStore.addComponentRelations =
    mockAs<typeof dataStore.addComponentRelations>(resolveNothing());
  dataStore.addPhysicalProperties =
    mockAs<typeof dataStore.addPhysicalProperties>(resolveNothing());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(resolveNothing());

  return { backRequest, viewerRequest };
}

describe("implicit model default attribute style on import", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore().clear();
  });

  test("activates geode_implicit_attribute with implicit colormap on ImplicitStructuralModel blocks", async () => {
    const modelId = "implicit-structural-model";
    const { viewerRequest } = setupBackAndViewerMocks({ [BLOCK_ID]: [IMPLICIT_ATTRIBUTE_NAME] });
    const dataStyleStore = useDataStyleStore();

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
        id: modelId,
        block_ids: [BLOCK_VIEWER_ID],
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
    const dataStyleStore = useDataStyleStore();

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
        id: modelId,
        block_ids: [SURFACE_VIEWER_ID],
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
    const dataStyleStore = useDataStyleStore();

    await importItem(modelItemPayload(modelId, "ImplicitCrossSection", false));

    expect(dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, SURFACE_ID)).toBe("constant");
    expect(
      dataStyleStore.modelSurfacesRemoteVertexAttributeName(modelId, SURFACE_ID),
    ).toBeUndefined();
  });

  test("keeps constant coloring on non-implicit models even if they carry geode_implicit_attribute", async () => {
    const modelId = "explicit-brep";
    const { backRequest } = setupBackAndViewerMocks({ [BLOCK_ID]: [IMPLICIT_ATTRIBUTE_NAME] });
    const dataStyleStore = useDataStyleStore();

    await importItem(modelItemPayload(modelId, "BRep", true));

    expect(dataStyleStore.modelBlockRemoteActiveColoring(modelId, BLOCK_ID)).toBe("constant");
    expect(backRequest).not.toHaveBeenCalled();
  });
});
