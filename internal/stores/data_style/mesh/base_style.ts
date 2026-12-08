import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

// Local imports
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const meshSchemas = viewer_schemas.opengeodeweb_viewer.mesh;

interface MeshBaseStyle {
  meshVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
  meshColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
}

export function useMeshBaseStyle(viewerId: ViewerId): MeshBaseStyle {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const viewerStore = useViewerStore();
  const dataStyleState = useDataStyleState(viewerId);

  function meshVisibility(meshId: MeshId): Visibility | undefined {
    return dataStyleState.getStyle(meshId).visibility;
  }
  async function setMeshVisibility(meshId: MeshId, visibility: Visibility): Promise<unknown> {
    const schema = meshSchemas.visibility;
    const params = { viewer_id: viewerId, id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          if (visibility !== undefined) {
            hybridViewerStore.setVisibility(meshId, visibility);
          }
          const mutatedId = await dataStyleState.mutateStyle(meshId, { visibility });
          return mutatedId;
        },
      },
    );
    return result;
  }

  function meshColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- color shape is defined by the data style schema.
    return dataStyleState.getStyle(meshId).color as ColorRGBA | undefined;
  }

  async function setMeshColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const schema = meshSchemas.color;
    const params = { viewer_id: viewerId, id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const mutatedId = await dataStyleState.mutateStyle(meshId, { color });
          return mutatedId;
        },
      },
    );
    return result;
  }

  return { meshVisibility, setMeshVisibility, meshColor, setMeshColor };
}
