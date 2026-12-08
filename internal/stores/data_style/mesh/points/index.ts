// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { useMeshPointsColorStyle } from "./color";
import { useMeshPointsCommonStyle } from "./common";
import { useMeshPointsSizeStyle } from "./size";
import { useMeshPointsVertexAttributeStyle } from "./vertex";
import { useMeshPointsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/when_defined";

// Local constants

interface MeshPointsActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useMeshPointsCommonStyle>;
  readonly colorStyle: ReturnType<typeof useMeshPointsColorStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useMeshPointsVertexAttributeStyle>;
}

function handleMeshPointsVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useMeshPointsVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshPointsVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshPointsVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshPointsVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshPointsVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshPointsVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshPointsVertexAttribute(meshId, vertex_attribute);
}

async function applyMeshPointsActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshPointsStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(deps.colorStyle.meshPointsColor(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshPointsColor(meshId, value);
      return applied;
    });
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshPointsVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  throw new Error(`Unknown mesh points coloring type: ${type}`);
}

async function setMeshPointsActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshPointsActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshPointsOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshPointsOpacity(meshId, value);
      return applied;
    });
  }
  return result;
}

async function applyMeshPointsStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useMeshPointsVisibilityStyle>,
  sizeStyle: ReturnType<typeof useMeshPointsSizeStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshPointsVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshPointsVisibility(meshId, value);
      return applied;
    }),
    whenDefined(sizeStyle.meshPointsSize(meshId), async (value) => {
      const applied = await sizeStyle.setMeshPointsSize(meshId, value);
      return applied;
    }),
    setMeshPointsActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshPointsStyleReturn = ReturnType<typeof useMeshPointsCommonStyle> & {
  meshPointsColoring: (meshId: MeshId) => StyleValues;
  meshPointsActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshPointsActiveColoring: (meshId: MeshId, type: ColoringType | undefined) => Promise<unknown>;
  applyMeshPointsStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useMeshPointsVisibilityStyle> &
  ReturnType<typeof useMeshPointsColorStyle> &
  ReturnType<typeof useMeshPointsSizeStyle> &
  ReturnType<typeof useMeshPointsVertexAttributeStyle>;

export function useMeshPointsStyle(viewerId: ViewerId): UseMeshPointsStyleReturn {
  const meshPointsCommonStyle = useMeshPointsCommonStyle(viewerId);
  const meshPointsVisibility = useMeshPointsVisibilityStyle(viewerId);
  const meshPointsColorStyle = useMeshPointsColorStyle(viewerId);
  const meshPointsSizeStyle = useMeshPointsSizeStyle(viewerId);
  const meshPointsVertexAttributeStyle = useMeshPointsVertexAttributeStyle(viewerId);

  const activeColoringDeps: MeshPointsActiveColoringDeps = {
    commonStyle: meshPointsCommonStyle,
    colorStyle: meshPointsColorStyle,
    vertexAttributeStyle: meshPointsVertexAttributeStyle,
  };

  function meshPointsColoring(meshId: MeshId): StyleValues {
    return meshPointsCommonStyle.meshPointsColoring(meshId);
  }

  function meshPointsActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshPointsColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshPointsActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshPointsActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshPointsStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshPointsStyle(
      meshId,
      meshPointsVisibility,
      meshPointsSizeStyle,
      meshPointsActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshPointsCommonStyle,
    meshPointsColoring,
    meshPointsActiveColoring,
    setMeshPointsActiveColoring: boundSetMeshPointsActiveColoring,
    applyMeshPointsStyle: boundApplyMeshPointsStyle,
    ...meshPointsVisibility,
    ...meshPointsColorStyle,
    ...meshPointsSizeStyle,
    ...meshPointsVertexAttributeStyle,
  };
}
