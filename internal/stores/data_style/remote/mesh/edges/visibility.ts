// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { showMeshVisibility } from "@ogw_internal/stores/data_style/light/mesh/light_view";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useMeshEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.visibility;

export function useMeshEdgesVisibilityStyle(): {
  meshEdgesVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshEdgesVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const hybridViewerStore = useHybridViewerStore();
  const meshEdgesCommonStyle = useMeshEdgesCommonStyle();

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
          showMeshVisibility(hybridViewerStore, meshId, "edges", visibility);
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
