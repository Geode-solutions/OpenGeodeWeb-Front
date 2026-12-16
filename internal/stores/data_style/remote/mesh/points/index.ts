// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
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
  readonly restyleLightItem: ReturnType<typeof useLightRestyle>["restyleLightItem"];
}

function handleMeshPointsVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshPointsVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshPointsRemoteVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshPointsRemoteVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshPointsRemoteVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshPointsRemoteVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshPointsRemoteVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshPointsRemoteVertexAttribute(meshId, vertex_attribute);
}

async function applyMeshPointsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshPointsRemoteStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(
      deps.colorStyle.meshPointsRemoteColor(meshId),
      async (value) => {
        const applied = await deps.colorStyle.setMeshPointsRemoteColor(meshId, value);
        return applied;
      },
    );
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshPointsVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  throw new Error(`Unknown mesh points coloring type: ${type}`);
}

async function setMeshPointsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshPointsRemoteActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshPointsRemoteOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshPointsRemoteOpacity(meshId, value);
      return applied;
    });
  }
  deps.restyleLightItem(meshId);
  return result;
}

async function applyMeshPointsRemoteStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshPointsVisibilityStyle>,
  sizeStyle: ReturnType<typeof useRemoteMeshPointsSizeStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshPointsActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshPointsRemoteVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshPointsRemoteVisibility(meshId, value);
      return applied;
    }),
    whenDefined(sizeStyle.meshPointsRemoteSize(meshId), async (value) => {
      const applied = await sizeStyle.setMeshPointsRemoteSize(meshId, value);
      return applied;
    }),
    setMeshPointsRemoteActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshPointsStyleReturn = ReturnType<typeof useRemoteMeshPointsCommonStyle> & {
  meshPointsRemoteColoring: (meshId: MeshId) => StyleValues;
  meshPointsRemoteActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshPointsRemoteActiveColoring: (
    meshId: MeshId,
    type: ColoringType | undefined,
  ) => Promise<unknown>;
  applyMeshPointsRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshPointsVisibilityStyle> &
  ReturnType<typeof useRemoteMeshPointsColorStyle> &
  ReturnType<typeof useRemoteMeshPointsSizeStyle> &
  ReturnType<typeof useRemoteMeshPointsVertexAttributeStyle>;

export function useRemoteMeshPointsStyle(viewerId: ViewerId): UseMeshPointsStyleReturn {
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);
  const meshPointsRemoteVisibility = useRemoteMeshPointsVisibilityStyle(viewerId);
  const meshPointsColorStyle = useRemoteMeshPointsColorStyle(viewerId);
  const meshPointsSizeStyle = useRemoteMeshPointsSizeStyle(viewerId);
  const meshPointsVertexAttributeStyle = useRemoteMeshPointsVertexAttributeStyle(viewerId);

  const activeColoringDeps: MeshPointsActiveColoringDeps = {
    restyleLightItem: useLightRestyle(viewerId).restyleLightItem,
    commonStyle: meshPointsCommonStyle,
    colorStyle: meshPointsColorStyle,
    vertexAttributeStyle: meshPointsVertexAttributeStyle,
  };

  function meshPointsRemoteColoring(meshId: MeshId): StyleValues {
    return meshPointsCommonStyle.meshPointsRemoteColoring(meshId);
  }

  function meshPointsRemoteActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshPointsRemoteColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshPointsRemoteActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshPointsRemoteActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshPointsRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshPointsRemoteStyle(
      meshId,
      meshPointsRemoteVisibility,
      meshPointsSizeStyle,
      meshPointsRemoteActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshPointsCommonStyle,
    meshPointsRemoteColoring,
    meshPointsRemoteActiveColoring,
    setMeshPointsRemoteActiveColoring: boundSetMeshPointsRemoteActiveColoring,
    applyMeshPointsRemoteStyle: boundApplyMeshPointsRemoteStyle,
    ...meshPointsRemoteVisibility,
    ...meshPointsColorStyle,
    ...meshPointsSizeStyle,
    ...meshPointsVertexAttributeStyle,
  };
}
