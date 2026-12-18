import type { ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { ComputedRef } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteImplicitModelDefaultStyle } from "./implicit";
import { useRemoteModelBlocksStyle } from "./blocks";
import { useRemoteModelColorStyle } from "./color";
import { useRemoteModelCornersStyle } from "./corners";
import { useRemoteModelEdgesStyle } from "./edges";
import { useRemoteModelLinesStyle } from "./lines";
import { useRemoteModelPointsStyle } from "./points";
import { useRemoteModelSelection } from "./selection";
import { useRemoteModelSurfacesStyle } from "./surfaces";
import { useRemoteModelVisibilityStyle } from "./visibility";

type UseModelStyleReturn = ReturnType<typeof useRemoteModelColorStyle> &
  ReturnType<typeof useRemoteModelVisibilityStyle> &
  ReturnType<typeof useRemoteModelBlocksStyle> &
  ReturnType<typeof useRemoteModelCornersStyle> &
  ReturnType<typeof useRemoteModelEdgesStyle> &
  ReturnType<typeof useRemoteModelLinesStyle> &
  ReturnType<typeof useRemoteModelPointsStyle> &
  ReturnType<typeof useRemoteModelSurfacesStyle> & {
    visibleMeshComponents: (modelId: ModelId) => ComputedRef<TreeNodeId[]>;
    applyModelRemoteStyle: (modelId: ModelId) => Promise<unknown[]>;
    setModelRemoteMeshComponentsDefaultStyle: (modelId: ModelId) => Promise<unknown[]>;
    applyImplicitDefaultStyle: ReturnType<typeof useRemoteImplicitModelDefaultStyle>;
  };

// oxlint-disable-next-line max-lines-per-function, max-statements
function useRemoteModelStyle(viewerId: ViewerId): UseModelStyleReturn {
  const dataStore = useDataStore();
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelCornersRemoteStyle = useRemoteModelCornersStyle(viewerId);
  const modelBlocksRemoteStyle = useRemoteModelBlocksStyle(viewerId);
  const modelEdgesRemoteStyle = useRemoteModelEdgesStyle(viewerId);
  const modelLinesRemoteStyle = useRemoteModelLinesStyle(viewerId);
  const modelPointsRemoteStyle = useRemoteModelPointsStyle(viewerId);
  const modelSurfacesRemoteStyle = useRemoteModelSurfacesStyle(viewerId);
  const applyImplicitDefaultStyle = useRemoteImplicitModelDefaultStyle(
    modelBlocksRemoteStyle,
    modelSurfacesRemoteStyle,
  );

  const componentStyleFunctions = {
    Corner: modelCornersRemoteStyle,
    Line: modelLinesRemoteStyle,
    Surface: modelSurfacesRemoteStyle,
    Block: modelBlocksRemoteStyle,
  };

  const modelColorStyle = useRemoteModelColorStyle(viewerId, componentStyleFunctions);
  const modelVisibilityStyle = useRemoteModelVisibilityStyle(viewerId, componentStyleFunctions);

  function visibleMeshComponents(modelId: ModelId): ComputedRef<TreeNodeId[]> {
    return useRemoteModelSelection(viewerId, modelId, dataStyleState);
  }

  async function applyModelRemoteStyle(modelId: ModelId): Promise<unknown[]> {
    const style = dataStyleState.getStyle(modelId);

    const results = await Promise.all([
      modelVisibilityStyle.setModelRemoteVisibility(modelId, style.visibility ?? false),
      modelBlocksRemoteStyle.applyModelBlocksRemoteStyle(modelId),
      modelSurfacesRemoteStyle.applyModelSurfacesRemoteStyle(modelId),
      modelLinesRemoteStyle.applyModelLinesRemoteStyle(modelId),
      modelCornersRemoteStyle.applyModelCornersRemoteStyle(modelId),
      modelPointsRemoteStyle.applyModelPointsRemoteStyle(modelId),
      modelEdgesRemoteStyle.applyModelEdgesRemoteStyle(modelId),
    ]);
    // Components points and edges come after the model ones, which override every component
    await Promise.all([
      modelSurfacesRemoteStyle.applyModelSurfacesPointsRemoteStyle(modelId),
      modelLinesRemoteStyle.applyModelLinesPointsRemoteStyle(modelId),
      modelBlocksRemoteStyle.applyModelBlocksPointsRemoteStyle(modelId),
      modelSurfacesRemoteStyle.applyModelSurfacesEdgesRemoteStyle(modelId),
      modelBlocksRemoteStyle.applyModelBlocksEdgesRemoteStyle(modelId),
    ]);
    return results;
  }

  async function setModelRemoteMeshComponentsDefaultStyle(modelId: ModelId): Promise<unknown[]> {
    await dataStore.item(modelId);
    const results = await Promise.all([
      modelBlocksRemoteStyle.setModelBlocksRemoteDefaultStyle(modelId),
      modelSurfacesRemoteStyle.setModelSurfacesRemoteDefaultStyle(modelId),
      modelLinesRemoteStyle.setModelLinesRemoteDefaultStyle(modelId),
      modelCornersRemoteStyle.setModelCornersRemoteDefaultStyle(modelId),
    ]);
    return results;
  }

  return {
    visibleMeshComponents,
    applyModelRemoteStyle,
    setModelRemoteMeshComponentsDefaultStyle,
    applyImplicitDefaultStyle,
    ...modelColorStyle,
    ...modelVisibilityStyle,
    ...modelBlocksRemoteStyle,
    ...modelCornersRemoteStyle,
    ...modelEdgesRemoteStyle,
    ...modelLinesRemoteStyle,
    ...modelPointsRemoteStyle,
    ...modelSurfacesRemoteStyle,
  };
}

export { useRemoteModelStyle };
