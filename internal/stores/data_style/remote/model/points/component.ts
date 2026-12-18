import {
  type ModelComponentElementStyle,
  useRemoteModelComponentElementStyle,
} from "@ogw_internal/stores/data_style/remote/model/element_style";
import {
  POINTS_DEFAULT_COLOR,
  POINTS_DEFAULT_SIZE,
  POINTS_DEFAULT_VISIBILITY,
} from "@ogw_front/utils/default_styles/constants";
import type { ElementStyle } from "@ogw_internal/stores/data_style/remote/model/element_style/types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Points of corners are the corners themselves, so only these components get their own points style
const POINTS_COMPONENT_TYPES = ["Line", "Surface", "Block"] as const;
type PointsComponentType = (typeof POINTS_COMPONENT_TYPES)[number];

const modelSchemas = viewer_schemas.opengeodeweb_viewer.model;
const COMPONENT_TYPE_KEYS = {
  Line: "lines",
  Surface: "surfaces",
  Block: "blocks",
} as const;

type ModelComponentPointsStyle = Omit<
  ModelComponentElementStyle,
  "size" | "setSize" | "mutateStyled" | "applyStyle"
> & {
  size: ModelComponentElementStyle["size"];
  setSize: ModelComponentElementStyle["setSize"];
  mutateStyledPoints: (modelId: ModelId, values: ElementStyle) => Promise<void>;
  applyPointsStyle: ModelComponentElementStyle["applyStyle"];
};

function useRemoteModelComponentPointsStyle(
  viewerId: ViewerId,
  type: PointsComponentType,
): ModelComponentPointsStyle {
  const schemas = modelSchemas[COMPONENT_TYPE_KEYS[type]].points;
  const { size, setSize, mutateStyled, applyStyle, ...style } = useRemoteModelComponentElementStyle(
    {
      viewerId,
      type,
      element: "points",
      sizeKey: "size",
      defaults: {
        visibility: POINTS_DEFAULT_VISIBILITY,
        size: POINTS_DEFAULT_SIZE,
        color: POINTS_DEFAULT_COLOR,
      },
      schemas: {
        visibility: schemas.visibility,
        size: schemas.size,
        color: schemas.color,
        vertexAttribute: schemas.attribute.vertex.attribute,
      },
    },
  );
  return {
    ...style,
    size,
    setSize,
    mutateStyledPoints: mutateStyled,
    applyPointsStyle: applyStyle,
  };
}

export { POINTS_COMPONENT_TYPES, useRemoteModelComponentPointsStyle };
export type { ModelComponentPointsStyle };
