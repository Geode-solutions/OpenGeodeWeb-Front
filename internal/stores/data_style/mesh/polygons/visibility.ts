import type { SceneId } from "@ogw_internal/stores/scenes/types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useMeshPolygonsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polygons.visibility;

export function useMeshPolygonsVisibilityStyle(sceneId: SceneId): {
  meshPolygonsVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshPolygonsVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolygonsCommonStyle = useMeshPolygonsCommonStyle(sceneId);

  function meshPolygonsVisibility(meshId: MeshId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility is defined as boolean in the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsStyle(meshId).visibility as Visibility | undefined;
  }
  async function setMeshPolygonsVisibility(
    meshId: MeshId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { scene_id: sceneId, id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsStyle(meshId, {
            visibility,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolygonsVisibility,
    setMeshPolygonsVisibility,
  };
}
