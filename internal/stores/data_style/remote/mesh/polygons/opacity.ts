import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPolygonsOpacity } from "@ogw_internal/stores/data_style/light/mesh/polygons/opacity";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polygons.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshPolygonsOpacityStyle(viewerId: ViewerId): {
  meshPolygonsRemoteOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPolygonsRemoteOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolygonsLightOpacity = useLightMeshPolygonsOpacity(viewerId);
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);

  function meshPolygonsRemoteConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId).constant as
      | ColorRGBA
      | undefined;
  }
  function meshPolygonsRemoteOpacity(meshId: MeshId): Opacity | undefined {
    return meshPolygonsRemoteConstantColor(meshId)?.alpha;
  }
  async function setMeshPolygonsRemoteOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPolygonsLightOpacity.setMeshPolygonsLightOpacity(meshId, opacity);
          const color = meshPolygonsRemoteConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsRemoteColoring(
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
    meshPolygonsRemoteOpacity,
    setMeshPolygonsRemoteOpacity,
  };
}
