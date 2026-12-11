import { useRemoteModelEdgesCommonStyle } from "./common";
import { useRemoteModelEdgesVisibilityStyle } from "./visibility";
import { useRemoteModelEdgesWidthStyle } from "./width";

export function useRemoteModelEdgesStyle(): ReturnType<typeof useRemoteModelEdgesCommonStyle> &
  ReturnType<typeof useRemoteModelEdgesVisibilityStyle> &
  ReturnType<typeof useRemoteModelEdgesWidthStyle> {
  const modelEdgesCommonStyle = useRemoteModelEdgesCommonStyle();
  const modelEdgesVisibilityStyle = useRemoteModelEdgesVisibilityStyle();
  const modelEdgesWidthStyle = useRemoteModelEdgesWidthStyle();

  return {
    ...modelEdgesCommonStyle,
    ...modelEdgesVisibilityStyle,
    ...modelEdgesWidthStyle,
  };
}
