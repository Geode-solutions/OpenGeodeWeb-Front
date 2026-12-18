import {
  EDGES_DEFAULT_COLOR,
  EDGES_DEFAULT_VISIBILITY,
  EDGES_DEFAULT_WIDTH,
} from "@ogw_front/utils/default_styles/constants";
import {
  type ModelComponentElementStyle,
  useRemoteModelComponentElementStyle,
} from "@ogw_internal/stores/data_style/remote/model/element_style";
import type { ElementStyle } from "@ogw_internal/stores/data_style/remote/model/element_style/types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Lines are edges themselves and corners have none, so only these components get their own edges style
const EDGES_COMPONENT_TYPES = ["Surface", "Block"] as const;
type EdgesComponentType = (typeof EDGES_COMPONENT_TYPES)[number];

const modelSchemas = viewer_schemas.opengeodeweb_viewer.model;
const COMPONENT_TYPE_KEYS = {
  Surface: "surfaces",
  Block: "blocks",
} as const;

type ModelComponentEdgesStyle = Omit<
  ModelComponentElementStyle,
  "size" | "setSize" | "mutateStyled" | "applyStyle"
> & {
  width: ModelComponentElementStyle["size"];
  setWidth: ModelComponentElementStyle["setSize"];
  mutateStyledEdges: (modelId: ModelId, values: ElementStyle) => Promise<void>;
  applyEdgesStyle: ModelComponentElementStyle["applyStyle"];
};

function useRemoteModelComponentEdgesStyle(
  viewerId: ViewerId,
  type: EdgesComponentType,
): ModelComponentEdgesStyle {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const schemas = modelSchemas[COMPONENT_TYPE_KEYS[type]].edges;
  const { size, setSize, mutateStyled, applyStyle, ...style } = useRemoteModelComponentElementStyle(
    {
      viewerId,
      type,
      element: "edges",
      sizeKey: "width",
      defaults: {
        visibility: EDGES_DEFAULT_VISIBILITY,
        size: EDGES_DEFAULT_WIDTH,
        color: EDGES_DEFAULT_COLOR,
      },
      schemas: {
        visibility: schemas.visibility,
        size: schemas.width,
        color: schemas.color,
        vertexAttribute: schemas.attribute.vertex.attribute,
      },
    },
  );

  // The viewer draws the edges of unstyled components in its own color, so they get the default one.
  // It is not stored as a component style: the explicit styles applied next override it
  async function applyEdgesStyle(modelId: ModelId): Promise<void> {
    const componentIds = await dataStore.getMeshComponentGeodeIds(modelId, type);
    const block_ids = await dataStore.getMeshComponentsBlockIds(modelId, componentIds);
    if (block_ids?.length) {
      await viewerStore.request({
        schema: schemas.color,
        params: { viewer_id: viewerId, id: modelId, block_ids, color: EDGES_DEFAULT_COLOR },
      });
    }
    await applyStyle(modelId);
  }

  return {
    ...style,
    width: size,
    setWidth: setSize,
    mutateStyledEdges: mutateStyled,
    applyEdgesStyle,
  };
}

export { EDGES_COMPONENT_TYPES, useRemoteModelComponentEdgesStyle };
export type { ModelComponentEdgesStyle };
