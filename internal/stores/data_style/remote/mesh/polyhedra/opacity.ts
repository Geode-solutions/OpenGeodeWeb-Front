import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshPolyhedraOpacity } from "@ogw_internal/stores/data_style/light/mesh/polyhedra/opacity";
import { useRemoteMeshPolyhedraCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshPolyhedraOpacityStyle(): {
  meshPolyhedraOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPolyhedraOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshPolyhedraOpacity = useLightMeshPolyhedraOpacity();
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle();

  function meshPolyhedraConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshPolyhedraOpacity(meshId: MeshId): Opacity | undefined {
    return meshPolyhedraConstantColor(meshId)?.alpha;
  }
  async function setMeshPolyhedraOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshPolyhedraOpacity.setLightMeshPolyhedraOpacity(meshId, opacity);
          const color = meshPolyhedraConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPolyhedraCommonStyle.mutateMeshPolyhedraColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolyhedraOpacity,
    setMeshPolyhedraOpacity,
  };
}
