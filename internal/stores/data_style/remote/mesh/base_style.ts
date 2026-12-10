import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightMeshBase } from "@ogw_internal/stores/data_style/light/mesh/base_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// Local constants
const meshSchemas = viewer_schemas.opengeodeweb_viewer.mesh;

interface MeshBaseStyle {
  meshRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
  meshRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
}

export function useRemoteMeshBaseStyle(): MeshBaseStyle {
  const viewerStore = useViewerStore();
  const lightMeshBase = useLightMeshBase();
  const dataStyleState = useRemoteDataStyleState();

  function meshRemoteVisibility(meshId: MeshId): Visibility | undefined {
    return dataStyleState.getStyle(meshId).visibility;
  }
  async function setMeshRemoteVisibility(meshId: MeshId, visibility: Visibility): Promise<unknown> {
    const schema = meshSchemas.visibility;
    const params = { id: meshId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshBase.setMeshLightVisibility(meshId, visibility);
          const mutatedId = await dataStyleState.mutateStyle(meshId, { visibility });
          return mutatedId;
        },
      },
    );
    return result;
  }

  function meshRemoteColor(meshId: MeshId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- color shape is defined by the data style schema.
    return dataStyleState.getStyle(meshId).color as ColorRGBA | undefined;
  }

  async function setMeshRemoteColor(meshId: MeshId, color: ColorRGBA): Promise<unknown> {
    const schema = meshSchemas.color;
    const params = { id: meshId, color };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightMeshBase.setMeshLightColor(meshId, color);
          const mutatedId = await dataStyleState.mutateStyle(meshId, { color });
          return mutatedId;
        },
      },
    );
    return result;
  }

  return { meshRemoteVisibility, setMeshRemoteVisibility, meshRemoteColor, setMeshRemoteColor };
}
