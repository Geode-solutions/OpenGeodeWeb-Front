import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

export function useMeshPolygonsCommonStyle(viewerId: ViewerId): {
  meshPolygonsStyle: (meshId: MeshId) => StyleValues;
  meshPolygonsColoring: (meshId: MeshId) => StyleValues;
  mutateMeshPolygonsStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPolygonsColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshPolygonsPolygonStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
} {
  const dataStyleState = useDataStyleState(viewerId);

  async function mutateMeshPolygonsStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      polygons: values,
    });
    return result;
  }

  function meshPolygonsStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).polygons ?? {};
  }

  function meshPolygonsColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshPolygonsStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshPolygonsColoring(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await mutateMeshPolygonsStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  async function mutateMeshPolygonsPolygonStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshPolygonsColoring(meshId, {
      polygon: values,
    });
    return result;
  }

  return {
    meshPolygonsStyle,
    meshPolygonsColoring,
    mutateMeshPolygonsStyle,
    mutateMeshPolygonsColoring,
    mutateMeshPolygonsPolygonStyle,
  };
}
