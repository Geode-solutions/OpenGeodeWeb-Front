import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useMeshPointsCommonStyle } from "./common";
import { useMeshPointsOpacityStyle } from "./opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.mesh.points.color;

export function useMeshPointsColorStyle(sceneId: SceneId): ReturnType<
  typeof useMeshPointsOpacityStyle
> & {
  meshPointsColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshPointsColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const meshPointsCommonStyle = useMeshPointsCommonStyle(sceneId);

  function meshPointsColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return meshPointsCommonStyle.meshPointsColoring(meshId).constant as ColorRGBA | undefined;
  }
  async function setMeshPointsColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const params = { scene_id: sceneId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutateResult = await meshPointsCommonStyle.mutateMeshPointsColoring(meshId, {
            constant: color,
          });
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    meshPointsColor,
    setMeshPointsColor,
    ...useMeshPointsOpacityStyle(sceneId),
  };
}
