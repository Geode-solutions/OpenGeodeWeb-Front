import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useMeshPolyhedraCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useMeshPolyhedraOpacityStyle(viewerId: ViewerId): {
  meshPolyhedraOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPolyhedraOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraCommonStyle = useMeshPolyhedraCommonStyle(viewerId);

  function meshPolyhedraConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshPolyhedraOpacity(meshId: MeshId): Opacity | undefined {
    return meshPolyhedraConstantColor(meshId)?.alpha;
  }
  async function setMeshPolyhedraOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const color = meshPolyhedraConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPolyhedraCommonStyle.mutateMeshPolyhedraColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolyhedraOpacity,
    setMeshPolyhedraOpacity,
  };
}
