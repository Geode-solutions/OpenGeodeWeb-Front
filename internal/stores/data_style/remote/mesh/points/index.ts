// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useRemoteMeshPointsColorStyle } from "./color";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useRemoteMeshPointsSizeStyle } from "./size";
import { useRemoteMeshPointsVertexAttributeStyle } from "./vertex";
import { useRemoteMeshPointsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants

interface MeshPointsActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useRemoteMeshPointsCommonStyle>;
  readonly colorStyle: ReturnType<typeof useRemoteMeshPointsColorStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useRemoteMeshPointsVertexAttributeStyle>;
}

function handleMeshPointsVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshPointsVertexAttributeStyle>,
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
  visibilityStyle: ReturnType<typeof useRemoteMeshPointsVisibilityStyle>,
  sizeStyle: ReturnType<typeof useRemoteMeshPointsSizeStyle>,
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

type UseMeshPointsStyleReturn = ReturnType<typeof useRemoteMeshPointsCommonStyle> & {
  meshPointsColoring: (meshId: MeshId) => StyleValues;
  meshPointsActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshPointsActiveColoring: (meshId: MeshId, type: ColoringType | undefined) => Promise<unknown>;
  applyMeshPointsStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshPointsVisibilityStyle> &
  ReturnType<typeof useRemoteMeshPointsColorStyle> &
  ReturnType<typeof useRemoteMeshPointsSizeStyle> &
  ReturnType<typeof useRemoteMeshPointsVertexAttributeStyle>;

export function useRemoteMeshPointsStyle(): UseMeshPointsStyleReturn {
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle();
  const meshPointsVisibility = useRemoteMeshPointsVisibilityStyle();
  const meshPointsColorStyle = useRemoteMeshPointsColorStyle();
  const meshPointsSizeStyle = useRemoteMeshPointsSizeStyle();
  const meshPointsVertexAttributeStyle = useRemoteMeshPointsVertexAttributeStyle();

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
