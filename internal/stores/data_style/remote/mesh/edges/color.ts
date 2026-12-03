import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshEdgesColor } from "@ogw_internal/stores/data_style/light/mesh/edges/color";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useRemoteMeshEdgesOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.color;

export function useRemoteMeshEdgesColorStyle(): ReturnType<
  typeof useRemoteMeshEdgesOpacityStyle
> & {
  meshEdgesColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshEdgesColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshEdgesColor = useLightMeshEdgesColor();
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle();

  function meshEdgesColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshEdgesColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshEdgesColor.setLightMeshEdgesColor(meshId, color);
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
    ...useRemoteMeshEdgesOpacityStyle(),
  };
}
