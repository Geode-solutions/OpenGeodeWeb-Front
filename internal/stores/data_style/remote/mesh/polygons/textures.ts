// Third party imports
import viewer_schemas, {
  type MeshApplyTexturesParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.apply_textures;

export function useRemoteMeshPolygonsTexturesStyle(viewerId: ViewerId): {
  meshPolygonsRemoteTextures: (meshId: MeshId) => MeshApplyTexturesParams["textures"] | undefined;
  setMeshPolygonsRemoteTextures: (
    meshId: MeshId,
    textures: MeshApplyTexturesParams["textures"],
  ) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);

  function meshPolygonsRemoteTextures(
    meshId: MeshId,
  ): MeshApplyTexturesParams["textures"] | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- textures shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId).textures as
      | MeshApplyTexturesParams["textures"]
      | undefined;
  }
  async function setMeshPolygonsRemoteTextures(
    meshId: MeshId,
    textures: MeshApplyTexturesParams["textures"],
  ): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, textures };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsRemoteStyle(meshId, {
            coloring: { textures },
          });
          // The light view has no texture: it shows the constant color
          restyleLightItem(meshId);
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolygonsRemoteTextures,
    setMeshPolygonsRemoteTextures,
  };
}
