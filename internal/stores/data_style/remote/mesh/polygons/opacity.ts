import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshPolygonsOpacity } from "@ogw_internal/stores/data_style/light/mesh/polygons/opacity";
import { useRemoteMeshPolygonsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.polygons.opacity;

// The opacity is the constant color alpha, the viewer applies it whatever the coloring
export function useRemoteMeshPolygonsOpacityStyle(): {
  meshPolygonsOpacity: (meshId: MeshId) => Opacity | undefined;
  setMeshPolygonsOpacity: (meshId: MeshId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshPolygonsOpacity = useLightMeshPolygonsOpacity();
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle();

  function meshPolygonsConstantColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsColoring(meshId).constant as ColorRGBA | undefined;
  }
  function meshPolygonsOpacity(meshId: MeshId): Opacity | undefined {
    return meshPolygonsConstantColor(meshId)?.alpha;
  }
  async function setMeshPolygonsOpacity(meshId: MeshId, opacity: Opacity): Promise<unknown> {
    const params = { id: meshId, opacity };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshPolygonsOpacity.setLightMeshPolygonsOpacity(meshId, opacity);
          const color = meshPolygonsConstantColor(meshId);
          if (color === undefined) {
            return undefined;
          }
          const mutateResult = await meshPolygonsCommonStyle.mutateMeshPolygonsColoring(meshId, {
            constant: { ...color, alpha: opacity },
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPolygonsOpacity,
    setMeshPolygonsOpacity,
  };
}
