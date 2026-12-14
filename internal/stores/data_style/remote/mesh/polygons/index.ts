// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshPolygonsColorStyle } from "./color";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useRemoteMeshPolygonsPolygonAttributeStyle } from "./polygon";
import { useRemoteMeshPolygonsTexturesStyle } from "./textures";
import { useRemoteMeshPolygonsVertexAttributeStyle } from "./vertex";
import { useRemoteMeshPolygonsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants

interface MeshPolygonsActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useRemoteMeshPolygonsCommonStyle>;
  readonly colorStyle: ReturnType<typeof useRemoteMeshPolygonsColorStyle>;
  readonly texturesStyle: ReturnType<typeof useRemoteMeshPolygonsTexturesStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useRemoteMeshPolygonsVertexAttributeStyle>;
  readonly polygonAttributeStyle: ReturnType<typeof useRemoteMeshPolygonsPolygonAttributeStyle>;
  readonly restyleLightItem: ReturnType<typeof useLightRestyle>["restyleLightItem"];
}

function handleMeshPolygonsVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshPolygonsVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshPolygonsRemoteVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshPolygonsRemoteVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshPolygonsRemoteVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshPolygonsRemoteVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshPolygonsRemoteVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshPolygonsRemoteVertexAttribute(meshId, vertex_attribute);
}

function handleMeshPolygonsPolygonColoring(
  meshId: MeshId,
  polygonAttributeStyle: ReturnType<typeof useRemoteMeshPolygonsPolygonAttributeStyle>,
): Promise<unknown> | undefined {
  const name = polygonAttributeStyle.meshPolygonsRemotePolygonAttributeName(meshId);
  const item = polygonAttributeStyle.meshPolygonsRemotePolygonAttributeItem(meshId);
  const [minimum, maximum] = polygonAttributeStyle.meshPolygonsRemotePolygonAttributeRange(meshId);
  const colorMap = polygonAttributeStyle.meshPolygonsRemotePolygonAttributeColorMap(meshId);
  const no_data_color = polygonAttributeStyle.meshPolygonsRemotePolygonAttributeNoDataColor(meshId);
  const polygon_attribute = {
    name,
    item,
    minimum,
    maximum,
    colorMap,
    no_data_color,
  };
  if (!isAttributeValid(polygon_attribute)) {
    return undefined;
  }
  return polygonAttributeStyle.setMeshPolygonsRemotePolygonAttribute(meshId, polygon_attribute);
}

async function applyMeshPolygonsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPolygonsActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshPolygonsRemoteStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(
      deps.colorStyle.meshPolygonsRemoteColor(meshId),
      async (value) => {
        const applied = await deps.colorStyle.setMeshPolygonsRemoteColor(meshId, value);
        return applied;
      },
    );
    return result;
  }
  if (type === "textures") {
    const textures = deps.texturesStyle.meshPolygonsRemoteTextures(meshId);
    // The viewer requires at least one texture: nothing to apply until one is picked.
    if (textures === undefined || textures.length === 0) {
      return undefined;
    }
    const result = await deps.texturesStyle.setMeshPolygonsRemoteTextures(meshId, textures);
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshPolygonsVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  if (type === "polygon") {
    const result = await handleMeshPolygonsPolygonColoring(meshId, deps.polygonAttributeStyle);
    return result;
  }
  throw new Error(`Unknown mesh polygons coloring type: ${type}`);
}

async function setMeshPolygonsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshPolygonsActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshPolygonsRemoteActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshPolygonsRemoteOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshPolygonsRemoteOpacity(meshId, value);
      return applied;
    });
  }
  deps.restyleLightItem(meshId);
  return result;
}

async function applyMeshPolygonsRemoteStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshPolygonsVisibilityStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshPolygonsActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshPolygonsRemoteVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshPolygonsRemoteVisibility(meshId, value);
      return applied;
    }),
    setMeshPolygonsRemoteActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshPolygonsStyleReturn = ReturnType<typeof useRemoteMeshPolygonsCommonStyle> & {
  meshPolygonsRemoteColoring: (meshId: MeshId) => StyleValues;
  meshPolygonsRemoteActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshPolygonsRemoteActiveColoring: (
    meshId: MeshId,
    type: ColoringType | undefined,
  ) => Promise<unknown>;
  applyMeshPolygonsRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshPolygonsVisibilityStyle> &
  ReturnType<typeof useRemoteMeshPolygonsColorStyle> &
  ReturnType<typeof useRemoteMeshPolygonsTexturesStyle> &
  ReturnType<typeof useRemoteMeshPolygonsVertexAttributeStyle> &
  ReturnType<typeof useRemoteMeshPolygonsPolygonAttributeStyle>;

export function useRemoteMeshPolygonsStyle(viewerId: ViewerId): UseMeshPolygonsStyleReturn {
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);
  const meshPolygonsRemoteVisibility = useRemoteMeshPolygonsVisibilityStyle(viewerId);
  const meshPolygonsColorStyle = useRemoteMeshPolygonsColorStyle(viewerId);
  const meshPolygonsTexturesStore = useRemoteMeshPolygonsTexturesStyle(viewerId);
  const meshPolygonsVertexAttributeStyle = useRemoteMeshPolygonsVertexAttributeStyle(viewerId);
  const meshPolygonsPolygonAttributeStyle = useRemoteMeshPolygonsPolygonAttributeStyle(viewerId);

  const activeColoringDeps: MeshPolygonsActiveColoringDeps = {
    restyleLightItem: useLightRestyle(viewerId).restyleLightItem,
    commonStyle: meshPolygonsCommonStyle,
    colorStyle: meshPolygonsColorStyle,
    texturesStyle: meshPolygonsTexturesStore,
    vertexAttributeStyle: meshPolygonsVertexAttributeStyle,
    polygonAttributeStyle: meshPolygonsPolygonAttributeStyle,
  };

  function meshPolygonsRemoteColoring(meshId: MeshId): StyleValues {
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId);
  }

  function meshPolygonsRemoteActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshPolygonsRemoteColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshPolygonsRemoteActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshPolygonsRemoteActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshPolygonsRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshPolygonsRemoteStyle(
      meshId,
      meshPolygonsRemoteVisibility,
      meshPolygonsRemoteActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshPolygonsCommonStyle,
    meshPolygonsRemoteColoring,
    meshPolygonsRemoteActiveColoring,
    setMeshPolygonsRemoteActiveColoring: boundSetMeshPolygonsRemoteActiveColoring,
    applyMeshPolygonsRemoteStyle: boundApplyMeshPolygonsRemoteStyle,
    ...meshPolygonsRemoteVisibility,
    ...meshPolygonsColorStyle,
    ...meshPolygonsTexturesStore,
    ...meshPolygonsVertexAttributeStyle,
    ...meshPolygonsPolygonAttributeStyle,
  };
}
