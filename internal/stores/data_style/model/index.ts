import type { ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { ComputedRef } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useImplicitModelDefaultStyle } from "./implicit";
import { useModelBlocksStyle } from "./blocks";
import { useModelColorStyle } from "./color";
import { useModelCornersStyle } from "./corners";
import { useModelEdgesStyle } from "./edges";
import { useModelLinesStyle } from "./lines";
import { useModelPointsStyle } from "./points";
import { useModelSelection } from "./selection";
import { useModelSurfacesStyle } from "./surfaces";
import { useModelVisibilityStyle } from "./visibility";

type UseModelStyleReturn = ReturnType<typeof useModelColorStyle> &
  ReturnType<typeof useModelVisibilityStyle> &
  ReturnType<typeof useModelBlocksStyle> &
  ReturnType<typeof useModelCornersStyle> &
  ReturnType<typeof useModelEdgesStyle> &
  ReturnType<typeof useModelLinesStyle> &
  ReturnType<typeof useModelPointsStyle> &
  ReturnType<typeof useModelSurfacesStyle> & {
    visibleMeshComponents: (modelId: ModelId) => ComputedRef<TreeNodeId[]>;
    applyModelStyle: (modelId: ModelId) => Promise<unknown[]>;
    setModelMeshComponentsDefaultStyle: (modelId: ModelId) => Promise<unknown[]>;
    applyImplicitDefaultStyle: ReturnType<typeof useImplicitModelDefaultStyle>;
  };

// oxlint-disable-next-line max-lines-per-function, max-statements
function useModelStyle(viewerId: ViewerId): UseModelStyleReturn {
  const dataStore = useDataStore();
  const dataStyleState = useDataStyleState(viewerId);
  const modelCornersStyle = useModelCornersStyle(viewerId);
  const modelBlocksStyle = useModelBlocksStyle(viewerId);
  const modelEdgesStyle = useModelEdgesStyle(viewerId);
  const modelLinesStyle = useModelLinesStyle(viewerId);
  const modelPointsStyle = useModelPointsStyle(viewerId);
  const modelSurfacesStyle = useModelSurfacesStyle(viewerId);
  const applyImplicitDefaultStyle = useImplicitModelDefaultStyle(
    modelBlocksStyle,
    modelSurfacesStyle,
  );

  const componentStyleFunctions = {
    Corner: modelCornersStyle,
    Line: modelLinesStyle,
    Surface: modelSurfacesStyle,
    Block: modelBlocksStyle,
  };

  const modelColorStyle = useModelColorStyle(viewerId, componentStyleFunctions);
  const modelVisibilityStyle = useModelVisibilityStyle(viewerId, componentStyleFunctions);

  function visibleMeshComponents(modelId: ModelId): ComputedRef<TreeNodeId[]> {
    return useModelSelection(viewerId, modelId, dataStyleState);
  }

  async function applyModelStyle(modelId: ModelId): Promise<unknown[]> {
    const style = dataStyleState.getStyle(modelId);

    const results = await Promise.all([
      modelVisibilityStyle.setModelVisibility(modelId, style.visibility ?? false),
      modelBlocksStyle.applyModelBlocksStyle(modelId),
      modelSurfacesStyle.applyModelSurfacesStyle(modelId),
      modelLinesStyle.applyModelLinesStyle(modelId),
      modelCornersStyle.applyModelCornersStyle(modelId),
      modelPointsStyle.applyModelPointsStyle(modelId),
      modelEdgesStyle.applyModelEdgesStyle(modelId),
    ]);
    // Components points and edges come after the model ones, which override every component
    await Promise.all([
      modelSurfacesStyle.applyModelSurfacesPointsStyle(modelId),
      modelLinesStyle.applyModelLinesPointsStyle(modelId),
      modelBlocksStyle.applyModelBlocksPointsStyle(modelId),
      modelSurfacesStyle.applyModelSurfacesEdgesStyle(modelId),
      modelBlocksStyle.applyModelBlocksEdgesStyle(modelId),
    ]);
    return results;
  }

  async function setModelMeshComponentsDefaultStyle(modelId: ModelId): Promise<unknown[]> {
    await dataStore.item(modelId);
    const results = await Promise.all([
      modelBlocksStyle.setModelBlocksDefaultStyle(modelId),
      modelSurfacesStyle.setModelSurfacesDefaultStyle(modelId),
      modelLinesStyle.setModelLinesDefaultStyle(modelId),
      modelCornersStyle.setModelCornersDefaultStyle(modelId),
    ]);
    return results;
  }

  return {
    visibleMeshComponents,
    applyModelStyle,
    setModelMeshComponentsDefaultStyle,
    applyImplicitDefaultStyle,
    ...modelColorStyle,
    ...modelVisibilityStyle,
    ...modelBlocksStyle,
    ...modelCornersStyle,
    ...modelEdgesStyle,
    ...modelLinesStyle,
    ...modelPointsStyle,
    ...modelSurfacesStyle,
  };
}

export { useModelStyle };
