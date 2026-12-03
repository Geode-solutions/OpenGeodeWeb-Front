// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshEdgesVisibility } from "@ogw_internal/stores/data_style/light/mesh/edges/visibility";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.visibility;

export function useRemoteMeshEdgesVisibilityStyle(): {
  meshEdgesVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshEdgesVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshEdgesVisibility = useLightMeshEdgesVisibility();
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle();

  function meshEdgesVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshEdgesCommonStyle.meshEdgesStyle(meshId).visibility as Visibility | undefined;
  }
  async function setMeshEdgesVisibility(meshId: MeshId, visibility: Visibility): Promise<unknown> {
    const params = { id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshEdgesVisibility.setLightMeshEdgesVisibility(meshId, visibility);
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesStyle(meshId, {
            visibility,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesVisibility,
    setMeshEdgesVisibility,
  };
}
