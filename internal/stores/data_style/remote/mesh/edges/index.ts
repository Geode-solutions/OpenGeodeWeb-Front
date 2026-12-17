// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshEdgesColorStyle } from "./color";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useRemoteMeshEdgesEdgeAttributeStyle } from "./edge";
import { useRemoteMeshEdgesVertexAttributeStyle } from "./vertex";
import { useRemoteMeshEdgesVisibilityStyle } from "./visibility";
import { useRemoteMeshEdgesWidthStyle } from "./width";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants

interface MeshEdgesActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useRemoteMeshEdgesCommonStyle>;
  readonly colorStyle: ReturnType<typeof useRemoteMeshEdgesColorStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useRemoteMeshEdgesVertexAttributeStyle>;
  readonly edgeAttributeStyle: ReturnType<typeof useRemoteMeshEdgesEdgeAttributeStyle>;
  readonly restyleLightItem: ReturnType<typeof useLightRestyle>["restyleLightItem"];
}

function handleMeshEdgesVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshEdgesVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshEdgesRemoteVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshEdgesRemoteVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshEdgesRemoteVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshEdgesRemoteVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshEdgesRemoteVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshEdgesRemoteVertexAttribute(meshId, vertex_attribute);
}

function handleMeshEdgesEdgeColoring(
  meshId: MeshId,
  edgeAttributeStyle: ReturnType<typeof useRemoteMeshEdgesEdgeAttributeStyle>,
): Promise<unknown> | undefined {
  const name = edgeAttributeStyle.meshEdgesRemoteEdgeAttributeName(meshId);
  const item = edgeAttributeStyle.meshEdgesRemoteEdgeAttributeItem(meshId);
  const [minimum, maximum] = edgeAttributeStyle.meshEdgesRemoteEdgeAttributeRange(meshId);
  const colorMap = edgeAttributeStyle.meshEdgesRemoteEdgeAttributeColorMap(meshId);
  const no_data_color = edgeAttributeStyle.meshEdgesRemoteEdgeAttributeNoDataColor(meshId);
  const edge_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(edge_attribute)) {
    return undefined;
  }
  return edgeAttributeStyle.setMeshEdgesRemoteEdgeAttribute(meshId, edge_attribute);
}

async function applyMeshEdgesRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshEdgesRemoteStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(
      deps.colorStyle.meshEdgesRemoteColor(meshId),
      async (value) => {
        const applied = await deps.colorStyle.setMeshEdgesRemoteColor(meshId, value);
        return applied;
      },
    );
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshEdgesVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  if (type === "edge") {
    const result = await handleMeshEdgesEdgeColoring(meshId, deps.edgeAttributeStyle);
    return result;
  }
  throw new Error(`Unknown mesh edges coloring type: ${type}`);
}

async function setMeshEdgesRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshEdgesRemoteActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshEdgesRemoteOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshEdgesRemoteOpacity(meshId, value);
      return applied;
    });
  }
  deps.restyleLightItem(meshId);
  return result;
}

async function applyMeshEdgesRemoteStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshEdgesVisibilityStyle>,
  widthStyle: ReturnType<typeof useRemoteMeshEdgesWidthStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshEdgesRemoteVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshEdgesRemoteVisibility(meshId, value);
      return applied;
    }),
    whenDefined(widthStyle.meshEdgesRemoteWidth(meshId), async (value) => {
      const applied = await widthStyle.setMeshEdgesRemoteWidth(meshId, value);
      return applied;
    }),
    setMeshEdgesRemoteActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshEdgesStyleReturn = ReturnType<typeof useRemoteMeshEdgesCommonStyle> & {
  meshEdgesRemoteColoring: (meshId: MeshId) => StyleValues;
  meshEdgesRemoteActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshEdgesRemoteActiveColoring: (
    meshId: MeshId,
    type: ColoringType | undefined,
  ) => Promise<unknown>;
  applyMeshEdgesRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshEdgesVisibilityStyle> &
  ReturnType<typeof useRemoteMeshEdgesColorStyle> &
  ReturnType<typeof useRemoteMeshEdgesWidthStyle> &
  ReturnType<typeof useRemoteMeshEdgesVertexAttributeStyle> &
  ReturnType<typeof useRemoteMeshEdgesEdgeAttributeStyle>;

export function useRemoteMeshEdgesStyle(viewerId: ViewerId): UseMeshEdgesStyleReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);
  const meshEdgesRemoteVisibility = useRemoteMeshEdgesVisibilityStyle(viewerId);
  const meshEdgesColorStyle = useRemoteMeshEdgesColorStyle(viewerId);
  const meshEdgesWidthStyle = useRemoteMeshEdgesWidthStyle(viewerId);
  const meshEdgesVertexAttributeStyle = useRemoteMeshEdgesVertexAttributeStyle(viewerId);
  const meshEdgesEdgeAttributeStyle = useRemoteMeshEdgesEdgeAttributeStyle(viewerId);

  const activeColoringDeps: MeshEdgesActiveColoringDeps = {
    restyleLightItem: useLightRestyle(viewerId).restyleLightItem,
    commonStyle: meshEdgesCommonStyle,
    colorStyle: meshEdgesColorStyle,
    vertexAttributeStyle: meshEdgesVertexAttributeStyle,
    edgeAttributeStyle: meshEdgesEdgeAttributeStyle,
  };

  function meshEdgesRemoteColoring(meshId: MeshId): StyleValues {
    return meshEdgesCommonStyle.meshEdgesRemoteColoring(meshId);
  }

  function meshEdgesRemoteActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshEdgesRemoteColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshEdgesRemoteActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshEdgesRemoteActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshEdgesRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshEdgesRemoteStyle(
      meshId,
      meshEdgesRemoteVisibility,
      meshEdgesWidthStyle,
      meshEdgesRemoteActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshEdgesCommonStyle,
    meshEdgesRemoteColoring,
    meshEdgesRemoteActiveColoring,
    setMeshEdgesRemoteActiveColoring: boundSetMeshEdgesRemoteActiveColoring,
    applyMeshEdgesRemoteStyle: boundApplyMeshEdgesRemoteStyle,
    ...meshEdgesRemoteVisibility,
    ...meshEdgesColorStyle,
    ...meshEdgesWidthStyle,
    ...meshEdgesVertexAttributeStyle,
    ...meshEdgesEdgeAttributeStyle,
  };
}
