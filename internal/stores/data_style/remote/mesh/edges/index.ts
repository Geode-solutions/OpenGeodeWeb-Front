// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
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
}

function handleMeshEdgesVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshEdgesVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshEdgesVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshEdgesVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshEdgesVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshEdgesVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshEdgesVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshEdgesVertexAttribute(meshId, vertex_attribute);
}

function handleMeshEdgesEdgeColoring(
  meshId: MeshId,
  edgeAttributeStyle: ReturnType<typeof useRemoteMeshEdgesEdgeAttributeStyle>,
): Promise<unknown> | undefined {
  const name = edgeAttributeStyle.meshEdgesEdgeAttributeName(meshId);
  const item = edgeAttributeStyle.meshEdgesEdgeAttributeItem(meshId);
  const [minimum, maximum] = edgeAttributeStyle.meshEdgesEdgeAttributeRange(meshId);
  const colorMap = edgeAttributeStyle.meshEdgesEdgeAttributeColorMap(meshId);
  const no_data_color = edgeAttributeStyle.meshEdgesEdgeAttributeNoDataColor(meshId);
  const edge_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(edge_attribute)) {
    return undefined;
  }
  return edgeAttributeStyle.setMeshEdgesEdgeAttribute(meshId, edge_attribute);
}

async function applyMeshEdgesActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshEdgesStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(deps.colorStyle.meshEdgesColor(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshEdgesColor(meshId, value);
      return applied;
    });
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

async function setMeshEdgesActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshEdgesActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshEdgesOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshEdgesOpacity(meshId, value);
      return applied;
    });
  }
  return result;
}

async function applyMeshEdgesStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshEdgesVisibilityStyle>,
  widthStyle: ReturnType<typeof useRemoteMeshEdgesWidthStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshEdgesActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshEdgesVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshEdgesVisibility(meshId, value);
      return applied;
    }),
    whenDefined(widthStyle.meshEdgesWidth(meshId), async (value) => {
      const applied = await widthStyle.setMeshEdgesWidth(meshId, value);
      return applied;
    }),
    setMeshEdgesActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshEdgesStyleReturn = ReturnType<typeof useRemoteMeshEdgesCommonStyle> & {
  meshEdgesColoring: (meshId: MeshId) => StyleValues;
  meshEdgesActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshEdgesActiveColoring: (meshId: MeshId, type: ColoringType | undefined) => Promise<unknown>;
  applyMeshEdgesStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshEdgesVisibilityStyle> &
  ReturnType<typeof useRemoteMeshEdgesColorStyle> &
  ReturnType<typeof useRemoteMeshEdgesWidthStyle> &
  ReturnType<typeof useRemoteMeshEdgesVertexAttributeStyle> &
  ReturnType<typeof useRemoteMeshEdgesEdgeAttributeStyle>;

export function useRemoteMeshEdgesStyle(): UseMeshEdgesStyleReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle();
  const meshEdgesVisibility = useRemoteMeshEdgesVisibilityStyle();
  const meshEdgesColorStyle = useRemoteMeshEdgesColorStyle();
  const meshEdgesWidthStyle = useRemoteMeshEdgesWidthStyle();
  const meshEdgesVertexAttributeStyle = useRemoteMeshEdgesVertexAttributeStyle();
  const meshEdgesEdgeAttributeStyle = useRemoteMeshEdgesEdgeAttributeStyle();

  const activeColoringDeps: MeshEdgesActiveColoringDeps = {
    commonStyle: meshEdgesCommonStyle,
    colorStyle: meshEdgesColorStyle,
    vertexAttributeStyle: meshEdgesVertexAttributeStyle,
    edgeAttributeStyle: meshEdgesEdgeAttributeStyle,
  };

  function meshEdgesColoring(meshId: MeshId): StyleValues {
    return meshEdgesCommonStyle.meshEdgesColoring(meshId);
  }

  function meshEdgesActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshEdgesColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshEdgesActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshEdgesActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshEdgesStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshEdgesStyle(
      meshId,
      meshEdgesVisibility,
      meshEdgesWidthStyle,
      meshEdgesActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshEdgesCommonStyle,
    meshEdgesColoring,
    meshEdgesActiveColoring,
    setMeshEdgesActiveColoring: boundSetMeshEdgesActiveColoring,
    applyMeshEdgesStyle: boundApplyMeshEdgesStyle,
    ...meshEdgesVisibility,
    ...meshEdgesColorStyle,
    ...meshEdgesWidthStyle,
    ...meshEdgesVertexAttributeStyle,
    ...meshEdgesEdgeAttributeStyle,
  };
}
