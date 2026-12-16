import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshCellsOpacity } from "@ogw_internal/stores/data_style/light/mesh/cells/opacity";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.cells.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshCellsOpacityStyle(viewerId: ViewerId): {
  meshCellsRemoteOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshCellsRemoteOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshCellsLightOpacity = useLightMeshCellsOpacity(viewerId);
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);

  function meshCellsRemoteConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshCellsRemoteOpacity(meshId: MeshId): Opacity | undefined {
    return meshCellsRemoteConstantColor(meshId)?.alpha;
  }
  async function setMeshCellsRemoteOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshCellsLightOpacity.setMeshCellsLightOpacity(meshId, opacity);
          const color = meshCellsRemoteConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshCellsCommonStyle.mutateMeshCellsRemoteColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshCellsRemoteOpacity,
    setMeshCellsRemoteOpacity,
  };
}
