import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteMeshPointsCommonStyle(viewerId: ViewerId): {
  meshPointsRemoteStyle: (meshId: MeshId) => StyleValues;
  meshPointsRemoteColoring: (meshId: MeshId) => StyleValues;
  mutateMeshPointsRemoteColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPointsRemoteStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPointsRemoteVisibility: (response: {
    id: MeshId;
    visibility: Visibility;
  }) => Promise<MeshId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateMeshPointsRemoteStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      points: values,
    });
    return result;
  }

  async function mutateMeshPointsRemoteVisibility(response: {
    id: MeshId;
    visibility: Visibility;
  }): Promise<MeshId> {
    const result = await mutateMeshPointsRemoteStyle(response.id, {
      visibility: response.visibility,
    });
    return result;
  }

  function meshPointsRemoteStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).points ?? {};
  }

  function meshPointsRemoteColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshPointsRemoteStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshPointsRemoteColoring(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshPointsRemoteStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  return {
    meshPointsRemoteStyle,
    meshPointsRemoteColoring,
    mutateMeshPointsRemoteColoring,
    mutateMeshPointsRemoteStyle,
    mutateMeshPointsRemoteVisibility,
  };
}
