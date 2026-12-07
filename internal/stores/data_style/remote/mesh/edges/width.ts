// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useLightMeshEdgesWidth } from "@ogw_internal/stores/data_style/light/mesh/edges/width";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.width;

export function useRemoteMeshEdgesWidthStyle(): {
  meshEdgesRemoteWidth: (meshId: MeshId) => EdgeWidth | undefined;
  setMeshEdgesRemoteWidth: (meshId: MeshId, width: EdgeWidth) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshEdgesLightWidth = useLightMeshEdgesWidth();
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle();

  function meshEdgesRemoteWidth(meshId: MeshId): EdgeWidth | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- width is defined as number in the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteStyle(meshId).width as EdgeWidth | undefined;
  }
  async function setMeshEdgesRemoteWidth(meshId: MeshId, width: EdgeWidth): Promise<unknown> {
    const params = { id: meshId, width };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshEdgesLightWidth.setMeshEdgesLightWidth(meshId, width);
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesRemoteStyle(meshId, {
            width,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesRemoteWidth,
    setMeshEdgesRemoteWidth,
  };
}
