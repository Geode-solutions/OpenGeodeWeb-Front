// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshPointsVisibility } from "@ogw_internal/stores/data_style/light/mesh/points/visibility";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.visibility;

export function useRemoteMeshPointsVisibilityStyle(): {
  meshPointsRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshPointsRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPointsLightVisibility = useLightMeshPointsVisibility();
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle();

  function meshPointsRemoteVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshPointsCommonStyle.meshPointsRemoteStyle(meshId).visibility as Visibility | undefined;
  }
  async function setMeshPointsRemoteVisibility(
    meshId: MeshId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async (response) => {
          meshPointsLightVisibility.setMeshPointsLightVisibility(meshId, visibility);
          const mutateResult =
            await meshPointsCommonStyle.mutateMeshPointsRemoteVisibility(response);
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsRemoteVisibility,
    setMeshPointsRemoteVisibility,
  };
}
