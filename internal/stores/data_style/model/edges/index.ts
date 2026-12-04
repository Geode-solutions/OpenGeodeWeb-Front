import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useModelEdgesCommonStyle } from "./common";
import { useModelEdgesVisibilityStyle } from "./visibility";
import { useModelEdgesWidthStyle } from "./width";

export function useModelEdgesStyle(
  viewerId: ViewerId,
): ReturnType<typeof useModelEdgesCommonStyle> &
  ReturnType<typeof useModelEdgesVisibilityStyle> &
  ReturnType<typeof useModelEdgesWidthStyle> {
  const modelEdgesCommonStyle = useModelEdgesCommonStyle(viewerId);
  const modelEdgesVisibilityStyle = useModelEdgesVisibilityStyle(viewerId);
  const modelEdgesWidthStyle = useModelEdgesWidthStyle(viewerId);

  return {
    ...modelEdgesCommonStyle,
    ...modelEdgesVisibilityStyle,
    ...modelEdgesWidthStyle,
  };
}
