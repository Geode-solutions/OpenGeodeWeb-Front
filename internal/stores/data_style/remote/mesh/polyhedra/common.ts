import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteMeshPolyhedraCommonStyle(viewerId: ViewerId): {
  meshPolyhedraRemoteStyle: (meshId: MeshId) => StyleValues;
  meshPolyhedraRemoteColoring: (meshId: MeshId) => StyleValues;
  mutateMeshPolyhedraRemoteStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPolyhedraRemoteColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateMeshPolyhedraRemoteStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      polyhedra: values,
    });
    return result;
  }

  function meshPolyhedraRemoteStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).polyhedra ?? {};
  }

  function meshPolyhedraRemoteColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshPolyhedraRemoteStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshPolyhedraRemoteColoring(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshPolyhedraRemoteStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  return {
    meshPolyhedraRemoteStyle,
    meshPolyhedraRemoteColoring,
    mutateMeshPolyhedraRemoteStyle,
    mutateMeshPolyhedraRemoteColoring,
  };
}
