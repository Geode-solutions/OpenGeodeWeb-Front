import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useMeshEdgesCommonStyle } from "./common";
import { useMeshEdgesOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.color;

export function useMeshEdgesColorStyle(viewerId: ViewerId): ReturnType<
  typeof useMeshEdgesOpacityStyle
> & {
  meshEdgesColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshEdgesColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshEdgesCommonStyle = useMeshEdgesCommonStyle(viewerId);

  function meshEdgesColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshEdgesColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesColor,
    setMeshEdgesColor,
    ...useMeshEdgesOpacityStyle(viewerId),
  };
}
