// Local imports
import type { PointSize, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteModelPointsCommonStyle } from "./common";
import { useRemoteModelPointsSizeStyle } from "./size";
import { useRemoteModelPointsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

export function useRemoteModelPointsStyle(viewerId: ViewerId): {
  applyModelPointsRemoteStyle: (modelId: ModelId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteModelPointsCommonStyle> &
  ReturnType<typeof useRemoteModelPointsVisibilityStyle> &
  ReturnType<typeof useRemoteModelPointsSizeStyle> {
  const modelPointsCommonStyle = useRemoteModelPointsCommonStyle(viewerId);
  const modelPointsVisibilityStyle = useRemoteModelPointsVisibilityStyle(viewerId);
  const modelPointsSizeStyle = useRemoteModelPointsSizeStyle(viewerId);

  async function applyModelPointsRemoteStyle(modelId: ModelId): Promise<unknown[]> {
    const style = modelPointsCommonStyle.modelPointsRemoteStyle(modelId);
    const result = await Promise.all([
      whenDefined(
        // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
        style.visibility as Visibility | undefined,
        async (visibility) => {
          const applied = await modelPointsVisibilityStyle.setModelPointsRemoteVisibility(
            modelId,
            visibility,
          );
          return applied;
        },
      ),
      whenDefined(
        // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
        style.size as PointSize | undefined,
        async (size) => {
          const applied = await modelPointsSizeStyle.setModelPointsRemoteSize(modelId, size);
          return applied;
        },
      ),
    ]);
    return result;
  }

  return {
    applyModelPointsRemoteStyle,
    ...modelPointsCommonStyle,
    ...modelPointsVisibilityStyle,
    ...modelPointsSizeStyle,
  };
}
