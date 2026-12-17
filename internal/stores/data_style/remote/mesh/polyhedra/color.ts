import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useLightMeshPolyhedraColor } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/color";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useRemoteMeshPolyhedraOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.color;

export function useRemoteMeshPolyhedraColorStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteMeshPolyhedraOpacityStyle
> & {
  meshPolyhedraRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPolyhedraRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraLightColor = useLightMeshPolyhedraColor(viewerId);
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);

  function meshPolyhedraRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId).constant as
      | ColorRGBA
      | undefined;
  }
  async function setMeshPolyhedraRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshPolyhedraLightColor.setMeshPolyhedraLightColor(meshId, color);
          const mutation_result = await meshPolyhedraCommonStyle.mutateMeshPolyhedraRemoteColoring(
            meshId,
            {
              constant: color,
            },
          );
          return mutation_result;
        },
      },
    );
    return result;
  }

  return {
    meshPolyhedraRemoteColor,
    setMeshPolyhedraRemoteColor,
    ...useRemoteMeshPolyhedraOpacityStyle(viewerId),
  };
}
