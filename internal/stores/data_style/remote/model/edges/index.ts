import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteModelEdgesCommonStyle } from "./common";
import { useRemoteModelEdgesVisibilityStyle } from "./visibility";
import { useRemoteModelEdgesWidthStyle } from "./width";

export function useRemoteModelEdgesStyle(
  viewerId: ViewerId,
): ReturnType<typeof useRemoteModelEdgesCommonStyle> &
  ReturnType<typeof useRemoteModelEdgesVisibilityStyle> &
  ReturnType<typeof useRemoteModelEdgesWidthStyle> {
  const modelEdgesCommonStyle = useRemoteModelEdgesCommonStyle(viewerId);
  const modelEdgesVisibilityStyle = useRemoteModelEdgesVisibilityStyle(viewerId);
  const modelEdgesWidthStyle = useRemoteModelEdgesWidthStyle(viewerId);

  return {
    ...modelEdgesCommonStyle,
    ...modelEdgesVisibilityStyle,
    ...modelEdgesWidthStyle,
  };
}
