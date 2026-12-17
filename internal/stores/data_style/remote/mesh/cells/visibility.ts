// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshCellsVisibility } from "@ogw_internal/stores/data_style/light/mesh/cells/visibility";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.cells.visibility;

export function useRemoteMeshCellsVisibilityStyle(viewerId: ViewerId): {
  meshCellsRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshCellsRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshCellsLightVisibility = useLightMeshCellsVisibility(viewerId);
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);

  function meshCellsRemoteVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteStyle(meshId).visibility as Visibility | undefined;
  }
  async function setMeshCellsRemoteVisibility(
    meshId: MeshId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshCellsLightVisibility.setMeshCellsLightVisibility(meshId, visibility);
          const mutateResult = await meshCellsCommonStyle.mutateMeshCellsRemoteStyle(meshId, {
            visibility,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshCellsRemoteVisibility,
    setMeshCellsRemoteVisibility,
  };
}
