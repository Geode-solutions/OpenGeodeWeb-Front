import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshEdgesOpacity } from "@ogw_internal/stores/data_style/light/mesh/edges/opacity";
import { useRemoteMeshEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.edges.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshEdgesOpacityStyle(): {
  meshEdgesRemoteOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshEdgesRemoteOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshEdgesLightOpacity = useLightMeshEdgesOpacity();
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle();

  function meshEdgesRemoteConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshEdgesRemoteOpacity(meshId: MeshId): Opacity | undefined {
    return meshEdgesRemoteConstantColor(meshId)?.alpha;
  }
  async function setMeshEdgesRemoteOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          meshEdgesLightOpacity.setMeshEdgesLightOpacity(meshId, opacity);
          const color = meshEdgesRemoteConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshEdgesCommonStyle.mutateMeshEdgesRemoteColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshEdgesRemoteOpacity,
    setMeshEdgesRemoteOpacity,
  };
}
