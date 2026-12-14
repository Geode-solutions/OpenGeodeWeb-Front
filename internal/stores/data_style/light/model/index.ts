import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightModelEdgesVisibility } from "./edges/visibility";
import { useLightModelEdgesWidth } from "./edges/width";
import { useLightModelPointsSize } from "./points/size";
import { useLightModelPointsVisibility } from "./points/visibility";
import { useLightModelTypeColor } from "./common_color";
import { useLightModelTypeVisibility } from "./common_visibility";
import { useLightModelVisibility } from "./visibility";

type LightModelStyle = ReturnType<typeof useLightModelEdgesVisibility> &
  ReturnType<typeof useLightModelEdgesWidth> &
  ReturnType<typeof useLightModelPointsSize> &
  ReturnType<typeof useLightModelPointsVisibility> &
  ReturnType<typeof useLightModelTypeColor> &
  ReturnType<typeof useLightModelTypeVisibility> &
  ReturnType<typeof useLightModelVisibility>;

// The light getters and setters of a model and of its components
export function useLightModelStyle(viewerId: ViewerId): LightModelStyle {
  return {
    ...useLightModelEdgesVisibility(viewerId),
    ...useLightModelEdgesWidth(viewerId),
    ...useLightModelPointsSize(viewerId),
    ...useLightModelPointsVisibility(viewerId),
    ...useLightModelTypeColor(viewerId),
    ...useLightModelTypeVisibility(viewerId),
    ...useLightModelVisibility(viewerId),
  };
}
