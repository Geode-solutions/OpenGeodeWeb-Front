import type { ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { ComputedRef } from "vue";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useModelSelection } from "./selection";
import { useRemoteImplicitModelDefaultStyle } from "./implicit";
import { useRemoteModelBlocksStyle } from "./blocks";
import { useRemoteModelColorStyle } from "./color";
import { useRemoteModelCornersStyle } from "./corners";
import { useRemoteModelEdgesStyle } from "./edges";
import { useRemoteModelLinesStyle } from "./lines";
import { useRemoteModelPointsStyle } from "./points";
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
    applyModelStyle: (modelId: ModelId) => Promise<unknown[]>;
    setModelMeshComponentsDefaultStyle: (modelId: ModelId) => Promise<unknown[]>;
    applyImplicitDefaultStyle: (
      modelId: ModelId,
      geodeObjectType: GeodeObjectType,
    ) => Promise<void>;
  };

// oxlint-disable-next-line max-lines-per-function, max-statements
function useRemoteModelStyle(): UseModelStyleReturn {
  const dataStore = useDataStore();
  const dataStyleState = useDataStyleState();
  const modelCornersStyle = useRemoteModelCornersStyle();
  const modelBlocksStyle = useRemoteModelBlocksStyle();
  const modelEdgesStyle = useRemoteModelEdgesStyle();
  const modelLinesStyle = useRemoteModelLinesStyle();
  const modelPointsStyle = useRemoteModelPointsStyle();
  const modelSurfacesStyle = useRemoteModelSurfacesStyle();
  const applyImplicitDefaultStyle = useRemoteImplicitModelDefaultStyle(
    modelBlocksStyle,
    modelSurfacesStyle,
  );

  const componentStyleFunctions = {
    Corner: modelCornersStyle,
    Line: modelLinesStyle,
    Surface: modelSurfacesStyle,
    Block: modelBlocksStyle,
  };

  const modelColorStyle = useRemoteModelColorStyle(componentStyleFunctions);
  const modelVisibilityStyle = useRemoteModelVisibilityStyle(componentStyleFunctions);

  function visibleMeshComponents(modelId: ModelId): ComputedRef<TreeNodeId[]> {
    return useModelSelection(modelId, dataStyleState);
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

export { useRemoteModelStyle };
