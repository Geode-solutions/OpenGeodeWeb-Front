import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import {
  applyModelBlocksRemoteConstantColoring,
  applyModelBlocksRemotePolyhedronColoring,
  applyModelBlocksRemoteVertexColoring,
} from "./apply_coloring";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelBlocksColor } from "./color";
import { useRemoteModelBlocksCommonStyle } from "./common";
import { useRemoteModelBlocksEdgesStyle } from "./edges";
import { useRemoteModelBlocksPointsStyle } from "./points";
import { useRemoteModelBlocksPolyhedronAttribute } from "./polyhedron";
import { useRemoteModelBlocksVertexAttribute } from "./vertex";
import { useRemoteModelBlocksVisibility } from "./visibility";

async function setModelBlocksRemoteDefaultStyle(_id: ModelId): Promise<void> {
  // Placeholder
}

type UseModelBlocksStyleReturn = {
  applyModelBlocksRemoteStyle: (modelId: ModelId) => Promise<void>;
  setModelBlocksRemoteDefaultStyle: (modelId: ModelId) => Promise<void>;
} & ReturnType<typeof useRemoteModelBlocksCommonStyle> &
  ReturnType<typeof useRemoteModelBlocksVisibility> &
  ReturnType<typeof useRemoteModelBlocksColor> &
  ReturnType<typeof useRemoteModelBlocksPointsStyle> &
  ReturnType<typeof useRemoteModelBlocksEdgesStyle> &
  ReturnType<typeof useRemoteModelBlocksVertexAttribute> &
  ReturnType<typeof useRemoteModelBlocksPolyhedronAttribute>;

// oxlint-disable-next-line max-lines-per-function
export function useRemoteModelBlocksStyle(viewerId: ViewerId): UseModelBlocksStyleReturn {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelBlocksCommonStyle(viewerId);
  const modelVisibilityStyle = useRemoteModelBlocksVisibility(viewerId);
  const modelColorStyle = useRemoteModelBlocksColor(viewerId);
  const modelBlocksVertexAttribute = useRemoteModelBlocksVertexAttribute(viewerId);
  const modelBlocksPolyhedronAttribute = useRemoteModelBlocksPolyhedronAttribute(viewerId);
  const modelBlocksPointsStyle = useRemoteModelBlocksPointsStyle(viewerId);
  const modelBlocksEdgesStyle = useRemoteModelBlocksEdgesStyle(viewerId);

  async function applyModelBlocksRemoteVisibilityStyle(
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
  ): Promise<unknown[]> {
    const visibilityGroups: Record<string, BlockGeodeId[]> = {};
    for (const block_geode_id of blocks_geode_ids) {
      const style = modelCommonStyle.modelBlockRemoteStyle(modelId, block_geode_id);
      const visibility = String(style.visibility);
      visibilityGroups[visibility] ??= [];
      visibilityGroups[visibility].push(block_geode_id);
    }
    const result = await Promise.all(
      Object.entries(visibilityGroups).map(async ([visibility, ids]) => {
        const visibilityResult = await modelVisibilityStyle.setModelBlocksRemoteVisibility(
          modelId,
          ids,
          visibility === "true",
        );
        return visibilityResult;
      }),
    );
    return result;
  }

  async function applyModelBlocksRemoteColoringStyle(
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
  ): Promise<unknown[]> {
    const activeColoringGroups: Record<string, BlockGeodeId[]> = {};
    for (const block_geode_id of blocks_geode_ids) {
      const activeColoring = String(
        modelColorStyle.modelBlockRemoteActiveColoring(modelId, block_geode_id),
      );
      activeColoringGroups[activeColoring] ??= [];
      activeColoringGroups[activeColoring].push(block_geode_id);
    }

    const coloringPromises: Promise<unknown>[] = [];

    for (const [type, type_blocks_geode_ids] of Object.entries(activeColoringGroups)) {
      if (type === "constant") {
        coloringPromises.push(
          ...applyModelBlocksRemoteConstantColoring(
            modelId,
            type_blocks_geode_ids,
            modelColorStyle,
          ),
        );
      } else if (type === "random") {
        coloringPromises.push(
          modelColorStyle.setModelBlocksRemoteColor(
            modelId,
            type_blocks_geode_ids,
            undefined,
            "random",
          ),
        );
      } else if (type === "vertex") {
        coloringPromises.push(
          ...applyModelBlocksRemoteVertexColoring(
            modelId,
            type_blocks_geode_ids,
            modelBlocksVertexAttribute,
          ),
        );
      } else if (type === "polyhedron") {
        coloringPromises.push(
          ...applyModelBlocksRemotePolyhedronColoring(
            modelId,
            type_blocks_geode_ids,
            modelBlocksPolyhedronAttribute,
          ),
        );
      }
    }

    const result = await Promise.all(coloringPromises);
    return result;
  }

  async function applyModelBlocksRemoteStyle(modelId: ModelId): Promise<void> {
    const blocks_geode_ids = await dataStore.getBlocksGeodeIds(modelId);
    if (blocks_geode_ids.length === 0) {
      return;
    }

    await Promise.all([
      applyModelBlocksRemoteVisibilityStyle(modelId, blocks_geode_ids),
      applyModelBlocksRemoteColoringStyle(modelId, blocks_geode_ids),
    ]);
  }

  return {
    applyModelBlocksRemoteStyle,
    setModelBlocksRemoteDefaultStyle,
    ...modelCommonStyle,
    ...modelVisibilityStyle,
    ...modelColorStyle,
    ...modelBlocksVertexAttribute,
    ...modelBlocksPolyhedronAttribute,
    ...modelBlocksPointsStyle,
    ...modelBlocksEdgesStyle,
  };
}
