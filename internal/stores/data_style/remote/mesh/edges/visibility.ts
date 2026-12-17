import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshEdgesVisibility } from "@ogw_internal/stores/data_style/light/mesh/edges/visibility";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.visibility;

export function useRemoteMeshEdgesVisibilityStyle(viewerId: ViewerId): {
  meshEdgesRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshEdgesRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshEdgesLightVisibility = useLightMeshEdgesVisibility(viewerId);
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);

  function meshEdgesRemoteVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteStyle(meshId).visibility as Visibility | undefined;
  }
  async function setMeshEdgesRemoteVisibility(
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
          meshEdgesLightVisibility.setMeshEdgesLightVisibility(meshId, visibility);
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesRemoteStyle(meshId, {
            visibility,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesRemoteVisibility,
    setMeshEdgesRemoteVisibility,
  };
}
