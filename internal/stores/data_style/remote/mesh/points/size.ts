// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightMeshPointsSize } from "@ogw_internal/stores/data_style/light/mesh/points/size";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.size;

export function useRemoteMeshPointsSizeStyle(viewerId: ViewerId): {
  meshPointsRemoteSize: (meshId: MeshId) => PointSize | undefined;
  setMeshPointsRemoteSize: (meshId: MeshId, size: PointSize) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPointsLightSize = useLightMeshPointsSize(viewerId);
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);

  function meshPointsRemoteSize(meshId: MeshId): PointSize | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- size is defined as number in the data style schema.
    return meshPointsCommonStyle.meshPointsRemoteStyle(meshId).size as PointSize | undefined;
  }
  async function setMeshPointsRemoteSize(meshId: MeshId, size: PointSize): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, size };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPointsLightSize.setMeshPointsLightSize(meshId, size);
          const mutateResult = await meshPointsCommonStyle.mutateMeshPointsRemoteStyle(meshId, {
            size,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsRemoteSize,
    setMeshPointsRemoteSize,
  };
}
