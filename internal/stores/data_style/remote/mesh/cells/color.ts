import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshCellsColor } from "@ogw_internal/stores/data_style/light/mesh/cells/color";
import { useRemoteMeshCellsCommonStyle } from "./common";
import { useRemoteMeshCellsOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.cells.color;

export function useRemoteMeshCellsColorStyle(): ReturnType<
  typeof useRemoteMeshCellsOpacityStyle
> & {
  meshCellsColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshCellsColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightMeshCellsColor = useLightMeshCellsColor();
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle();

  function meshCellsColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshCellsColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshCellsColor.setLightMeshCellsColor(meshId, color);
          const mutateResult = await meshCellsCommonStyle.mutateMeshCellsColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshCellsColor,
    setMeshCellsColor,
    ...useRemoteMeshCellsOpacityStyle(),
  };
}
