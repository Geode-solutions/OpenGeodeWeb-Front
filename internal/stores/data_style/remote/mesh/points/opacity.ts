import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPointsOpacity } from "@ogw_internal/stores/data_style/light/mesh/points/opacity";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshPointsOpacityStyle(viewerId: ViewerId): {
  meshPointsRemoteOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPointsRemoteOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPointsLightOpacity = useLightMeshPointsOpacity(viewerId);
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);

  function meshPointsRemoteConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPointsCommonStyle.meshPointsRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshPointsRemoteOpacity(meshId: MeshId): Opacity | undefined {
    return meshPointsRemoteConstantColor(meshId)?.alpha;
  }
  async function setMeshPointsRemoteOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPointsLightOpacity.setMeshPointsLightOpacity(meshId, opacity);
          const color = meshPointsRemoteConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPointsCommonStyle.mutateMeshPointsRemoteColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsRemoteOpacity,
    setMeshPointsRemoteOpacity,
  };
}
