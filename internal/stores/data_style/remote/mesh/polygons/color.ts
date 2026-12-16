import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPolygonsColor } from "@ogw_internal/stores/data_style/light/mesh/polygons/color";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useRemoteMeshPolygonsOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polygons.color;

export function useRemoteMeshPolygonsColorStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteMeshPolygonsOpacityStyle
> & {
  meshPolygonsRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPolygonsRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolygonsLightColor = useLightMeshPolygonsColor(viewerId);
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);

  function meshPolygonsRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId).constant as
      | ColorRGBA
      | undefined;
  }
  async function setMeshPolygonsRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPolygonsLightColor.setMeshPolygonsLightColor(meshId, color);
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsRemoteColoring(
            meshId,
            {
              constant: color,
            },
          );
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolygonsRemoteColor,
    setMeshPolygonsRemoteColor,
    ...useRemoteMeshPolygonsOpacityStyle(viewerId),
  };
}
