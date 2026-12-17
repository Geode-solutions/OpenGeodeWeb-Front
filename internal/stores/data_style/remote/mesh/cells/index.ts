// Third party imports

// Local imports
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshCellsCellAttributeStyle } from "./cell";
import { useRemoteMeshCellsColorStyle } from "./color";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useRemoteMeshCellsTexturesStyle } from "./textures";
import { useRemoteMeshCellsVertexAttributeStyle } from "./vertex";
import { useRemoteMeshCellsVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants

interface MeshCellsActiveColoringDeps {
  readonly commonStyle: ReturnType<typeof useRemoteMeshCellsCommonStyle>;
  readonly colorStyle: ReturnType<typeof useRemoteMeshCellsColorStyle>;
  readonly texturesStyle: ReturnType<typeof useRemoteMeshCellsTexturesStyle>;
  readonly vertexAttributeStyle: ReturnType<typeof useRemoteMeshCellsVertexAttributeStyle>;
  readonly cellAttributeStyle: ReturnType<typeof useRemoteMeshCellsCellAttributeStyle>;
  readonly restyleLightItem: ReturnType<typeof useLightRestyle>["restyleLightItem"];
}

function handleMeshCellsVertexColoring(
  meshId: MeshId,
  vertexAttributeStyle: ReturnType<typeof useRemoteMeshCellsVertexAttributeStyle>,
): Promise<unknown> | undefined {
  const name = vertexAttributeStyle.meshCellsRemoteVertexAttributeName(meshId);
  const item = vertexAttributeStyle.meshCellsRemoteVertexAttributeItem(meshId);
  const [minimum, maximum] = vertexAttributeStyle.meshCellsRemoteVertexAttributeRange(meshId);
  const colorMap = vertexAttributeStyle.meshCellsRemoteVertexAttributeColorMap(meshId);
  const no_data_color = vertexAttributeStyle.meshCellsRemoteVertexAttributeNoDataColor(meshId);
  const vertex_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(vertex_attribute)) {
    return undefined;
  }
  return vertexAttributeStyle.setMeshCellsRemoteVertexAttribute(meshId, vertex_attribute);
}

function handleMeshCellsCellColoring(
  meshId: MeshId,
  cellAttributeStyle: ReturnType<typeof useRemoteMeshCellsCellAttributeStyle>,
): Promise<unknown> | undefined {
  const name = cellAttributeStyle.meshCellsRemoteCellAttributeName(meshId);
  const item = cellAttributeStyle.meshCellsRemoteCellAttributeItem(meshId);
  const [minimum, maximum] = cellAttributeStyle.meshCellsRemoteCellAttributeRange(meshId);
  const colorMap = cellAttributeStyle.meshCellsRemoteCellAttributeColorMap(meshId);
  const no_data_color = cellAttributeStyle.meshCellsRemoteCellAttributeNoDataColor(meshId);
  const cell_attribute = { name, item, minimum, maximum, colorMap, no_data_color };
  if (!isAttributeValid(cell_attribute)) {
    return undefined;
  }
  return cellAttributeStyle.setMeshCellsRemoteCellAttribute(meshId, cell_attribute);
}

async function applyMeshCellsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshCellsActiveColoringDeps,
): Promise<unknown> {
  await deps.commonStyle.mutateMeshCellsRemoteStyle(meshId, {
    coloring: { active: type },
  });
  if (type === "constant") {
    const result = await whenDefined(
      deps.colorStyle.meshCellsRemoteColor(meshId),
      async (value) => {
        const applied = await deps.colorStyle.setMeshCellsRemoteColor(meshId, value);
        return applied;
      },
    );
    return result;
  }
  if (type === "textures") {
    const textures = deps.texturesStyle.meshCellsRemoteTextures(meshId);
    // The viewer requires at least one texture: nothing to apply until one is picked.
    if (textures === undefined || textures.length === 0) {
      return undefined;
    }
    const result = await deps.texturesStyle.setMeshCellsRemoteTextures(meshId, textures);
    return result;
  }
  if (type === "vertex") {
    const result = await handleMeshCellsVertexColoring(meshId, deps.vertexAttributeStyle);
    return result;
  }
  if (type === "cell") {
    const result = await handleMeshCellsCellColoring(meshId, deps.cellAttributeStyle);
    return result;
  }
  throw new Error(`Unknown mesh cells coloring type: ${type}`);
}

async function setMeshCellsRemoteActiveColoring(
  meshId: MeshId,
  type: ColoringType | undefined,
  deps: MeshCellsActiveColoringDeps,
): Promise<unknown> {
  const result = await applyMeshCellsRemoteActiveColoring(meshId, type, deps);
  if (type !== "constant") {
    // Attribute and textures colorings keep the actor opacity: restore the stored one
    await whenDefined(deps.colorStyle.meshCellsRemoteOpacity(meshId), async (value) => {
      const applied = await deps.colorStyle.setMeshCellsRemoteOpacity(meshId, value);
      return applied;
    });
  }
  deps.restyleLightItem(meshId);
  return result;
}

async function applyMeshCellsRemoteStyle(
  meshId: MeshId,
  visibilityStyle: ReturnType<typeof useRemoteMeshCellsVisibilityStyle>,
  activeColoringType: ColoringType | undefined,
  deps: MeshCellsActiveColoringDeps,
): Promise<unknown[]> {
  const result = await Promise.all([
    whenDefined(visibilityStyle.meshCellsRemoteVisibility(meshId), async (value) => {
      const applied = await visibilityStyle.setMeshCellsRemoteVisibility(meshId, value);
      return applied;
    }),
    setMeshCellsRemoteActiveColoring(meshId, activeColoringType, deps),
  ]);
  return result;
}

type UseMeshCellsStyleReturn = ReturnType<typeof useRemoteMeshCellsCommonStyle> & {
  meshCellsRemoteColoring: (meshId: MeshId) => StyleValues;
  meshCellsRemoteActiveColoring: (meshId: MeshId) => ColoringType | undefined;
  setMeshCellsRemoteActiveColoring: (
    meshId: MeshId,
    type: ColoringType | undefined,
  ) => Promise<unknown>;
  applyMeshCellsRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshCellsVisibilityStyle> &
  ReturnType<typeof useRemoteMeshCellsColorStyle> &
  ReturnType<typeof useRemoteMeshCellsTexturesStyle> &
  ReturnType<typeof useRemoteMeshCellsVertexAttributeStyle> &
  ReturnType<typeof useRemoteMeshCellsCellAttributeStyle>;

export function useRemoteMeshCellsStyle(viewerId: ViewerId): UseMeshCellsStyleReturn {
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);
  const meshCellsRemoteVisibility = useRemoteMeshCellsVisibilityStyle(viewerId);
  const meshCellsColorStyle = useRemoteMeshCellsColorStyle(viewerId);
  const meshCellsTexturesStore = useRemoteMeshCellsTexturesStyle(viewerId);
  const meshCellsVertexAttributeStyle = useRemoteMeshCellsVertexAttributeStyle(viewerId);
  const meshCellsCellAttributeStyle = useRemoteMeshCellsCellAttributeStyle(viewerId);

  const activeColoringDeps: MeshCellsActiveColoringDeps = {
    restyleLightItem: useLightRestyle(viewerId).restyleLightItem,
    commonStyle: meshCellsCommonStyle,
    colorStyle: meshCellsColorStyle,
    texturesStyle: meshCellsTexturesStore,
    vertexAttributeStyle: meshCellsVertexAttributeStyle,
    cellAttributeStyle: meshCellsCellAttributeStyle,
  };

  function meshCellsRemoteColoring(meshId: MeshId): StyleValues {
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId);
  }

  function meshCellsRemoteActiveColoring(meshId: MeshId): ColoringType | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.active is defined as string in the data style schema.
    return meshCellsRemoteColoring(meshId).active as ColoringType | undefined;
  }

  async function boundSetMeshCellsRemoteActiveColoring(
    meshId: MeshId,
    type: ColoringType | undefined,
  ): Promise<unknown> {
    const result = await setMeshCellsRemoteActiveColoring(meshId, type, activeColoringDeps);
    return result;
  }

  async function boundApplyMeshCellsRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const result = await applyMeshCellsRemoteStyle(
      meshId,
      meshCellsRemoteVisibility,
      meshCellsRemoteActiveColoring(meshId),
      activeColoringDeps,
    );
    return result;
  }

  return {
    ...meshCellsCommonStyle,
    meshCellsRemoteColoring,
    meshCellsRemoteActiveColoring,
    setMeshCellsRemoteActiveColoring: boundSetMeshCellsRemoteActiveColoring,
    applyMeshCellsRemoteStyle: boundApplyMeshCellsRemoteStyle,
    ...meshCellsRemoteVisibility,
    ...meshCellsColorStyle,
    ...meshCellsTexturesStore,
    ...meshCellsVertexAttributeStyle,
    ...meshCellsCellAttributeStyle,
  };
}
