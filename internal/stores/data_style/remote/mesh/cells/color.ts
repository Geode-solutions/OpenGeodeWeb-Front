import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshCellsColor } from "@ogw_internal/stores/data_style/light/mesh/cells/color";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useRemoteMeshCellsOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.cells.color;

export function useRemoteMeshCellsColorStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteMeshCellsOpacityStyle
> & {
  meshCellsRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshCellsRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshCellsLightColor = useLightMeshCellsColor(viewerId);
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);

  function meshCellsRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshCellsRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshCellsLightColor.setMeshCellsLightColor(meshId, color);
          const mutateResult = await meshCellsCommonStyle.mutateMeshCellsRemoteColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshCellsRemoteColor,
    setMeshCellsRemoteColor,
    ...useRemoteMeshCellsOpacityStyle(viewerId),
  };
}
