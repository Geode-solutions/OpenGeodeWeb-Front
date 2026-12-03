// Local imports
import type { PointSize, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import { useRemoteModelPointsCommonStyle } from "./common";
import { useRemoteModelPointsSizeStyle } from "./size";
import { useRemoteModelPointsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

export function useRemoteModelPointsStyle(): {
  applyModelPointsStyle: (modelId: ModelId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteModelPointsCommonStyle> &
  ReturnType<typeof useRemoteModelPointsVisibilityStyle> &
  ReturnType<typeof useRemoteModelPointsSizeStyle> {
  const modelPointsCommonStyle = useRemoteModelPointsCommonStyle();
  const modelPointsVisibilityStyle = useRemoteModelPointsVisibilityStyle();
  const modelPointsSizeStyle = useRemoteModelPointsSizeStyle();

  async function applyModelPointsStyle(modelId: ModelId): Promise<unknown[]> {
    const style = modelPointsCommonStyle.modelPointsStyle(modelId);
    const result = await Promise.all([
      whenDefined(
        // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
        style.visibility as Visibility | undefined,
        async (visibility) => {
          const applied = await modelPointsVisibilityStyle.setModelPointsVisibility(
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
          const applied = await modelPointsSizeStyle.setModelPointsSize(modelId, size);
          return applied;
        },
      ),
    ]);
    return result;
  }

  return {
    applyModelPointsStyle,
    ...modelPointsCommonStyle,
    ...modelPointsVisibilityStyle,
    ...modelPointsSizeStyle,
  };
}
