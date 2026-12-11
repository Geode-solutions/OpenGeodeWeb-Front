// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshPolyhedraVisibility } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/visibility";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.visibility;

export function useRemoteMeshPolyhedraVisibilityStyle(): {
  meshPolyhedraRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshPolyhedraRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraLightVisibility = useLightMeshPolyhedraVisibility();
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle();

  function meshPolyhedraRemoteVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteStyle(meshId).visibility as
      | Visibility
      | undefined;
  }
  async function setMeshPolyhedraRemoteVisibility(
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
        response_function: async () => {
          meshPolyhedraLightVisibility.setMeshPolyhedraLightVisibility(meshId, visibility);
          const mutation_result = await meshPolyhedraCommonStyle.mutateMeshPolyhedraRemoteStyle(
            meshId,
            {
              visibility,
            },
          );
          return mutation_result;
        },
      },
    );
    return result;
  }

  return {
    meshPolyhedraRemoteVisibility,
    setMeshPolyhedraRemoteVisibility,
  };
}
