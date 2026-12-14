import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteMeshEdgesCommonStyle(viewerId: ViewerId): {
  meshEdgesRemoteStyle: (meshId: MeshId) => StyleValues;
  meshEdgesRemoteColoring: (meshId: MeshId) => StyleValues;
  mutateMeshEdgesRemoteStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshEdgesRemoteColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateMeshEdgesRemoteStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      edges: values,
    });
    return result;
  }

  function meshEdgesRemoteStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).edges ?? {};
  }

  function meshEdgesRemoteColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshEdgesRemoteStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshEdgesRemoteColoring(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshEdgesRemoteStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  return {
    meshEdgesRemoteStyle,
    meshEdgesRemoteColoring,
    mutateMeshEdgesRemoteStyle,
    mutateMeshEdgesRemoteColoring,
  };
}
