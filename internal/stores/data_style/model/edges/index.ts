import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { useModelEdgesCommonStyle } from "./common";
import { useModelEdgesVisibilityStyle } from "./visibility";
import { useModelEdgesWidthStyle } from "./width";

export function useModelEdgesStyle(
  sceneId: SceneId,
): ReturnType<typeof useModelEdgesCommonStyle> &
  ReturnType<typeof useModelEdgesVisibilityStyle> &
  ReturnType<typeof useModelEdgesWidthStyle> {
  const modelEdgesCommonStyle = useModelEdgesCommonStyle(sceneId);
  const modelEdgesVisibilityStyle = useModelEdgesVisibilityStyle(sceneId);
  const modelEdgesWidthStyle = useModelEdgesWidthStyle(sceneId);

  return {
    ...modelEdgesCommonStyle,
    ...modelEdgesVisibilityStyle,
    ...modelEdgesWidthStyle,
  };
}
