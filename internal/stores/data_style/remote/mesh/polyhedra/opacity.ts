import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPolyhedraOpacity } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/opacity";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshPolyhedraOpacityStyle(viewerId: ViewerId): {
  meshPolyhedraRemoteOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPolyhedraRemoteOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraLightOpacity = useLightMeshPolyhedraOpacity(viewerId);
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);

  function meshPolyhedraRemoteConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId).constant as
      | ColorRGBA
      | undefined;
  }
  function meshPolyhedraRemoteOpacity(meshId: MeshId): Opacity | undefined {
    return meshPolyhedraRemoteConstantColor(meshId)?.alpha;
  }
  async function setMeshPolyhedraRemoteOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPolyhedraLightOpacity.setMeshPolyhedraLightOpacity(meshId, opacity);
          const color = meshPolyhedraRemoteConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPolyhedraCommonStyle.mutateMeshPolyhedraRemoteColoring(
            meshId,
            {
              constant: { ...color, alpha: opacity },
            },
          );
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolyhedraRemoteOpacity,
    setMeshPolyhedraRemoteOpacity,
  };
}
