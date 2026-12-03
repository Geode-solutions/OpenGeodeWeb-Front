// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { MeshId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightMeshPointsSize } from "@ogw_internal/stores/data_style/light/mesh/points/size";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.size;

export function useRemoteMeshPointsSizeStyle(): {
  meshPointsSize: (meshId: MeshId) => PointSize | undefined;
  setMeshPointsSize: (meshId: MeshId, size: PointSize) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshPointsSize = useLightMeshPointsSize();
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle();

  function meshPointsSize(meshId: MeshId): PointSize | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- size is defined as number in the data style schema.
    return meshPointsCommonStyle.meshPointsStyle(meshId).size as PointSize | undefined;
  }
  async function setMeshPointsSize(meshId: MeshId, size: PointSize): Promise<unknown> {
    const params = { id: meshId, size };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshPointsSize.setLightMeshPointsSize(meshId, size);
          const mutateResult = await meshPointsCommonStyle.mutateMeshPointsStyle(meshId, { size });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsSize,
    setMeshPointsSize,
  };
}
