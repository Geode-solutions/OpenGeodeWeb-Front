// Third party imports
import viewer_schemas, {
  type MeshApplyTexturesParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.apply_textures;

export function useRemoteMeshCellsTexturesStyle(viewerId: ViewerId): {
  meshCellsRemoteTextures: (meshId: MeshId) => MeshApplyTexturesParams["textures"] | undefined;
  setMeshCellsRemoteTextures: (
    meshId: MeshId,
    textures: MeshApplyTexturesParams["textures"],
  ) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);

  function meshCellsRemoteTextures(
    meshId: MeshId,
  ): MeshApplyTexturesParams["textures"] | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- textures shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId).textures as
      | MeshApplyTexturesParams["textures"]
      | undefined;
  }
  async function setMeshCellsRemoteTextures(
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
          const mutateResult = await meshCellsCommonStyle.mutateMeshCellsRemoteStyle(meshId, {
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
    meshCellsRemoteTextures,
    setMeshCellsRemoteTextures,
  };
}
