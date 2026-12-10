import type { BlockId, ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

export function useRemoteModelBlocksCommonStyle(): {
  modelBlocksRemoteStyle: (modelId: ModelId) => StyleValues;
  modelBlockRemoteStyle: (modelId: ModelId, block_id?: BlockId) => StyleValues;
  modelBlockRemoteColoring: (modelId: ModelId, block_id?: BlockId) => StyleValues;
  mutateModelBlocksRemoteColoring: (
    modelId: ModelId,
    blocks_ids: BlockId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelBlocksRemoteTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
} {
  const dataStyleState = useRemoteDataStyleState();
  const modelCommonStyle = useRemoteModelCommonStyle();

  function modelBlocksRemoteStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).blocks ?? {};
  }

  function modelComponentTypeBlocksRemoteStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelBlocksRemoteStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, "Block");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelBlockRemoteStyle(modelId: ModelId, block_id?: BlockId): StyleValues {
    if (block_id === undefined) {
      return modelComponentTypeBlocksRemoteStyle(modelId);
    }
    const typeStyle = modelComponentTypeBlocksRemoteStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, block_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelBlockRemoteColoring(modelId: ModelId, block_id?: BlockId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelBlockRemoteStyle(modelId, block_id).coloring as StyleValues;
  }

  async function mutateModelBlocksRemoteColoring(
    modelId: ModelId,
    blocks_ids: BlockId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, blocks_ids, {
      coloring: values,
    });
  }

  async function mutateModelBlocksRemoteTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, "Block", {
      coloring: values,
    });
  }

  return {
    modelBlocksRemoteStyle,
    modelBlockRemoteStyle,
    modelBlockRemoteColoring,
    mutateModelBlocksRemoteColoring,
    mutateModelBlocksRemoteTypeColoring,
  };
}
