// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshPolygonsVisibility } from "@ogw_internal/stores/data_style/light/mesh/polygons/visibility";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polygons.visibility;

export function useRemoteMeshPolygonsVisibilityStyle(viewerId: ViewerId): {
  meshPolygonsRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshPolygonsRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolygonsLightVisibility = useLightMeshPolygonsVisibility(viewerId);
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);

  function meshPolygonsRemoteVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteStyle(meshId).visibility as
      | Visibility
      | undefined;
  }
  async function setMeshPolygonsRemoteVisibility(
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
          meshPolygonsLightVisibility.setMeshPolygonsLightVisibility(meshId, visibility);
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsRemoteStyle(meshId, {
            visibility,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolygonsRemoteVisibility,
    setMeshPolygonsRemoteVisibility,
  };
}
