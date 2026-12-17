import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPointsColor } from "@ogw_internal/stores/data_style/light/mesh/points/color";
import { useRemoteMeshPointsCommonStyle } from "./common";
import { useRemoteMeshPointsOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.color;

export function useRemoteMeshPointsColorStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteMeshPointsOpacityStyle
> & {
  meshPointsRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPointsRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPointsLightColor = useLightMeshPointsColor(viewerId);
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);

  function meshPointsRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPointsCommonStyle.meshPointsRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshPointsRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPointsLightColor.setMeshPointsLightColor(meshId, color);
          const mutateResult = await meshPointsCommonStyle.mutateMeshPointsRemoteColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsRemoteColor,
    setMeshPointsRemoteColor,
    ...useRemoteMeshPointsOpacityStyle(viewerId),
  };
}
