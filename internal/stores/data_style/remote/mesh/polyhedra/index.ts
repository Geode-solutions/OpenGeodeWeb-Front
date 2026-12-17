// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshPolyhedraColorStyle } from "./color";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useRemoteMeshPolyhedraPolyhedronAttributeStyle } from "./polyhedron";
import { useRemoteMeshPolyhedraVertexAttributeStyle } from "./vertex";
import { useRemoteMeshPolyhedraVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants

interface MeshPolyhedraActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useRemoteMeshPolyhedraCommonStyle>;
  readonly colorStyle: ReturnType<typeof useRemoteMeshPolyhedraColorStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useRemoteMeshPolyhedraVertexAttributeStyle>;
  readonly polyhedronAttributeStyle: ReturnType<
    typeof useRemoteMeshPolyhedraPolyhedronAttributeStyle
  >;
  readonly restyleLightItem: ReturnType<typeof useLightRestyle>["restyleLightItem"];
}

function handleMeshPolyhedraVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshPolyhedraVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshPolyhedraRemoteVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshPolyhedraRemoteVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshPolyhedraRemoteVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshPolyhedraRemoteVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshPolyhedraRemoteVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshPolyhedraRemoteVertexAttribute(meshId, vertex_attribute);
}

function handleMeshPolyhedraPolyhedronColoring(
  meshId: MeshId,
  polyhedronAttributeStyle: ReturnType<typeof useRemoteMeshPolyhedraPolyhedronAttributeStyle>,
): Promise<unknown> | undefined {
  const name = polyhedronAttributeStyle.meshPolyhedraRemotePolyhedronAttributeName(meshId);
  const item = polyhedronAttributeStyle.meshPolyhedraRemotePolyhedronAttributeItem(meshId);
  const [minimum, maximum] =
    polyhedronAttributeStyle.meshPolyhedraRemotePolyhedronAttributeRange(meshId);
  const colorMap = polyhedronAttributeStyle.meshPolyhedraRemotePolyhedronAttributeColorMap(meshId);
  const no_data_color =
    polyhedronAttributeStyle.meshPolyhedraRemotePolyhedronAttributeNoDataColor(meshId);
  const polyhedron_attribute = {
    name,
    item,
    minimum,
    maximum,
    colorMap,
    no_data_color,
  };
  if (!isAttributeValid(polyhedron_attribute)) {
    return undefined;
  }
  return polyhedronAttributeStyle.setMeshPolyhedraRemotePolyhedronAttribute(
    meshId,
    polyhedron_attribute,
  );
}

async function applyMeshPolyhedraRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPolyhedraActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshPolyhedraRemoteStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(
      deps.colorStyle.meshPolyhedraRemoteColor(meshId),
      async (value) => {
        const applied = await deps.colorStyle.setMeshPolyhedraRemoteColor(meshId, value);
        return applied;
      },
    );
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshPolyhedraVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  if (type === "polyhedron") {
    const result = await handleMeshPolyhedraPolyhedronColoring(
      meshId,
      deps.polyhedronAttributeStyle,
    );
    return result;
  }
  throw new Error(`Unknown mesh polyhedra coloring type: ${type}`);
}

async function setMeshPolyhedraRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPolyhedraActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshPolyhedraRemoteActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshPolyhedraRemoteOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshPolyhedraRemoteOpacity(meshId, value);
      return applied;
    });
  }
  deps.restyleLightItem(meshId);
  return result;
}

async function applyMeshPolyhedraRemoteStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshPolyhedraVisibilityStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshPolyhedraActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshPolyhedraRemoteVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshPolyhedraRemoteVisibility(meshId, value);
      return applied;
    }),
    setMeshPolyhedraRemoteActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshPolyhedraStyleReturn = ReturnType<typeof useRemoteMeshPolyhedraCommonStyle> & {
  meshPolyhedraRemoteColoring: (meshId: MeshId) => StyleValues;
  meshPolyhedraRemoteActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshPolyhedraRemoteActiveColoring: (
    meshId: MeshId,
    type: ColoringType | undefined,
  ) => Promise<unknown>;
  applyMeshPolyhedraRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshPolyhedraVisibilityStyle> &
  ReturnType<typeof useRemoteMeshPolyhedraColorStyle> &
  ReturnType<typeof useRemoteMeshPolyhedraVertexAttributeStyle> &
  ReturnType<typeof useRemoteMeshPolyhedraPolyhedronAttributeStyle>;

export function useRemoteMeshPolyhedraStyle(viewerId: ViewerId): UseMeshPolyhedraStyleReturn {
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);
  const meshPolyhedraRemoteVisibility = useRemoteMeshPolyhedraVisibilityStyle(viewerId);
  const meshPolyhedraColorStyle = useRemoteMeshPolyhedraColorStyle(viewerId);
  const meshPolyhedraVertexAttributeStyle = useRemoteMeshPolyhedraVertexAttributeStyle(viewerId);
  const meshPolyhedraPolyhedronAttributeStyle =
    useRemoteMeshPolyhedraPolyhedronAttributeStyle(viewerId);

  const activeColoringDeps: MeshPolyhedraActiveColoringDeps = {
    restyleLightItem: useLightRestyle(viewerId).restyleLightItem,
    commonStyle: meshPolyhedraCommonStyle,
    colorStyle: meshPolyhedraColorStyle,
    vertexAttributeStyle: meshPolyhedraVertexAttributeStyle,
    polyhedronAttributeStyle: meshPolyhedraPolyhedronAttributeStyle,
  };

  function meshPolyhedraRemoteColoring(meshId: MeshId): StyleValues {
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId);
  }

  function meshPolyhedraRemoteActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshPolyhedraRemoteColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshPolyhedraRemoteActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshPolyhedraRemoteActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshPolyhedraRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshPolyhedraRemoteStyle(
      meshId,
      meshPolyhedraRemoteVisibility,
      meshPolyhedraRemoteActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshPolyhedraCommonStyle,
    meshPolyhedraRemoteColoring,
    meshPolyhedraRemoteActiveColoring,
    setMeshPolyhedraRemoteActiveColoring: boundSetMeshPolyhedraRemoteActiveColoring,
    applyMeshPolyhedraRemoteStyle: boundApplyMeshPolyhedraRemoteStyle,
    ...meshPolyhedraRemoteVisibility,
    ...meshPolyhedraColorStyle,
    ...meshPolyhedraVertexAttributeStyle,
    ...meshPolyhedraPolyhedronAttributeStyle,
  };
}
