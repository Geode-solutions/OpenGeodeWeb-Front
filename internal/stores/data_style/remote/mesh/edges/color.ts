import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshEdgesColor } from "@ogw_internal/stores/data_style/light/mesh/edges/color";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useRemoteMeshEdgesOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.color;

export function useRemoteMeshEdgesColorStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteMeshEdgesOpacityStyle
> & {
  meshEdgesRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshEdgesRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshEdgesLightColor = useLightMeshEdgesColor(viewerId);
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);

  function meshEdgesRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshEdgesRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshEdgesLightColor.setMeshEdgesLightColor(meshId, color);
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesRemoteColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesRemoteColor,
    setMeshEdgesRemoteColor,
    ...useRemoteMeshEdgesOpacityStyle(viewerId),
  };
}
