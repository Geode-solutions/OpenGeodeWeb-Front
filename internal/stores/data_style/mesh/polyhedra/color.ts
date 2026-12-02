import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useMeshPolyhedraCommonStyle } from "./common";
import { useMeshPolyhedraOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.color;

export function useMeshPolyhedraColorStyle(viewerId: ViewerId): ReturnType<
  typeof useMeshPolyhedraOpacityStyle
> & {
  meshPolyhedraColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPolyhedraColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraCommonStyle = useMeshPolyhedraCommonStyle(viewerId);

  function meshPolyhedraColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshPolyhedraColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutation_result = await meshPolyhedraCommonStyle.mutateMeshPolyhedraColoring(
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
    meshPolyhedraColor,
    setMeshPolyhedraColor,
    ...useMeshPolyhedraOpacityStyle(viewerId),
  };
}
