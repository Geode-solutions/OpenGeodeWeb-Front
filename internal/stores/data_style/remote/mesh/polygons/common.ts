import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteMeshPolygonsCommonStyle(viewerId: ViewerId): {
  meshPolygonsRemoteStyle: (meshId: MeshId) => StyleValues;
  meshPolygonsRemoteColoring: (meshId: MeshId) => StyleValues;
  mutateMeshPolygonsRemoteStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPolygonsRemoteColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPolygonsRemotePolygonStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateMeshPolygonsRemoteStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      polygons: values,
    });
    return result;
  }

  function meshPolygonsRemoteStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).polygons ?? {};
  }

  function meshPolygonsRemoteColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshPolygonsRemoteStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshPolygonsRemoteColoring(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshPolygonsRemoteStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  async function mutateMeshPolygonsRemotePolygonStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshPolygonsRemoteColoring(meshId, {
      polygon: values,
    });
    return result;
  }

  return {
    meshPolygonsRemoteStyle,
    meshPolygonsRemoteColoring,
    mutateMeshPolygonsRemoteStyle,
    mutateMeshPolygonsRemoteColoring,
    mutateMeshPolygonsRemotePolygonStyle,
  };
}
