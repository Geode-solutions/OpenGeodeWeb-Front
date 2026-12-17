import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  StyleValues,
} from "@ogw_internal/stores/data_style/remote/types.js";
import type {
  ModelComponentStyleKey,
  ModelComponentTypeStyleKey,
  ViewerKeyed,
} from "@ogw_internal/database/types";
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  writeTransaction,
} from "@ogw_internal/database/accessors";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

interface ComponentStyleUpdate {
  id_component: ModelComponentId;
  values: StyleValues;
}

interface UseModelComponentStyleMutationsReturn {
  mutateComponentStyle: (
    modelId: ModelId,
    componentId: ModelComponentId,
    values: StyleValues,
  ) => Promise<unknown>;
  mutateModelComponentTypeRemoteStyle: (
    modelId: ModelId,
    type: ModelComponentType,
    values: StyleValues,
  ) => Promise<void>;
}

interface UseModelComponentsStyleMutationReturn {
  mutateComponentStyles: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: StyleValues,
  ) => Promise<void>;
}

interface UseModelComponentsPerComponentStyleMutationReturn {
  bulkMutateComponentStylesPerComponent: (
    modelId: ModelId,
    componentUpdates: ComponentStyleUpdate[],
  ) => Promise<void>;
}

// A new active coloring restyles the light view, also when no attribute setter follows (no valid attribute yet)
function changesActiveColoring(values: StyleValues): boolean {
  const { coloring } = values;
  return typeof coloring === "object" && coloring !== null && "active" in coloring;
}

function useRemoteModelComponentStyleMutations(
  viewerId: ViewerId,
): UseModelComponentStyleMutationsReturn {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const { restyleLightItem } = useLightRestyle(viewerId);
  const componentDataStyleTable = componentDataStyleDb();
  const componentTypeDataStyleTable = componentTypeDataStyleDb();

  async function mutateComponentStyle(
    modelId: ModelId,
    componentId: ModelComponentId,
    values: StyleValues,
  ): Promise<unknown> {
    dataStyleState.updateComponentStyleCache(modelId, componentId, values);
    const key: ModelComponentStyleKey = [viewerId, modelId, componentId];
    const entry: ViewerKeyed<ModelComponentStyle> = (await componentDataStyleTable.get(key)) ?? {
      viewer_id: viewerId,
      id_model: modelId,
      id_component: componentId,
    };
    merge(entry, values);
    const result = await componentDataStyleTable.put(structuredClone(toRaw(entry)));
    if (changesActiveColoring(values)) {
      restyleLightItem(modelId);
    }
    return result;
  }

  async function mutateModelComponentTypeRemoteStyle(
    modelId: ModelId,
    type: ModelComponentType,
    values: StyleValues,
  ): Promise<void> {
    dataStyleState.updateModelComponentTypeRemoteStyleCache(modelId, type, values);
    await writeTransaction([componentTypeDataStyleTable], async () => {
      const key: ModelComponentTypeStyleKey = [viewerId, modelId, type];
      const entry: ViewerKeyed<ModelComponentTypeStyle> = (await componentTypeDataStyleTable.get(
        key,
      )) ?? {
        viewer_id: viewerId,
        id_model: modelId,
        type,
      };
      merge(entry, values);
      return componentTypeDataStyleTable.put(structuredClone(toRaw(entry)));
    });
  }

  return {
    mutateComponentStyle,
    mutateModelComponentTypeRemoteStyle,
  };
}

function useRemoteModelComponentsStyleMutation(
  viewerId: ViewerId,
): UseModelComponentsStyleMutationReturn {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const { restyleLightItem } = useLightRestyle(viewerId);
  const componentDataStyleTable = componentDataStyleDb();

  async function mutateComponentStyles(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: StyleValues,
  ): Promise<void> {
    dataStyleState.bulkUpdateComponentStylesCache(modelId, componentIds, values);
    await writeTransaction([componentDataStyleTable], async () => {
      const keys: ModelComponentStyleKey[] = componentIds.map((componentId) => [
        viewerId,
        modelId,
        componentId,
      ]);
      const existing = await componentDataStyleTable.bulkGet(keys);
      const updates = componentIds.map((componentId, index) => {
        const style: ViewerKeyed<ModelComponentStyle> = existing[index] ?? {
          viewer_id: viewerId,
          id_model: modelId,
          id_component: componentId,
        };
        merge(style, values);
        return toRaw(style);
      });

      return componentDataStyleTable.bulkPut(structuredClone(updates));
    });
    if (changesActiveColoring(values)) {
      restyleLightItem(modelId);
    }
  }

  return {
    mutateComponentStyles,
  };
}

function useRemoteModelComponentsPerComponentStyleMutation(
  viewerId: ViewerId,
): UseModelComponentsPerComponentStyleMutationReturn {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const componentDataStyleTable = componentDataStyleDb();

  async function bulkMutateComponentStylesPerComponent(
    modelId: ModelId,
    componentUpdates: ComponentStyleUpdate[],
  ): Promise<void> {
    dataStyleState.bulkUpdateComponentStyleCache(modelId, componentUpdates);
    await writeTransaction([componentDataStyleTable], async () => {
      const keys: ModelComponentStyleKey[] = componentUpdates.map((update) => [
        viewerId,
        modelId,
        update.id_component,
      ]);
      const existing = await componentDataStyleTable.bulkGet(keys);
      const updates = componentUpdates.map(({ id_component, values }, index) => {
        const style: ViewerKeyed<ModelComponentStyle> = existing[index] ?? {
          viewer_id: viewerId,
          id_model: modelId,
          id_component,
        };
        merge(style, values);
        return toRaw(style);
      });
      return componentDataStyleTable.bulkPut(structuredClone(updates));
    });
  }

  return {
    bulkMutateComponentStylesPerComponent,
  };
}
export {
  useRemoteModelComponentStyleMutations,
  useRemoteModelComponentsStyleMutation,
  useRemoteModelComponentsPerComponentStyleMutation,
};
export type { ComponentStyleUpdate };
