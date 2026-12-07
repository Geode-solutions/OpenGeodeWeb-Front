import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshPolyhedraColor } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/color";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useRemoteMeshPolyhedraOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.color;

export function useRemoteMeshPolyhedraColorStyle(): ReturnType<
  typeof useRemoteMeshPolyhedraOpacityStyle
> & {
  meshPolyhedraRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPolyhedraRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPolyhedraLightColor = useLightMeshPolyhedraColor();
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle();

  function meshPolyhedraRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId).constant as
      | ColorRGBA
      | undefined;
  }
  async function setMeshPolyhedraRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { id: meshId, color };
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
    ...useRemoteMeshPolyhedraOpacityStyle(),
  };
}
