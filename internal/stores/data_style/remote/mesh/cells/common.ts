import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteMeshCellsCommonStyle(viewerId: ViewerId): {
  meshCellsRemoteStyle: (meshId: MeshId) => StyleValues;
  meshCellsRemoteColoring: (meshId: MeshId) => StyleValues;
  mutateMeshCellsRemoteStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshCellsRemoteColoring: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  mutateMeshCellsRemoteCellStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateMeshCellsRemoteStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await dataStyleState.mutateStyle(meshId, {
      cells: values,
    });
    return result;
  }

  function meshCellsRemoteStyle(meshId: MeshId): StyleValues {
    return dataStyleState.getStyle(meshId).cells ?? {};
  }

  function meshCellsRemoteColoring(meshId: MeshId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return meshCellsRemoteStyle(meshId).coloring as StyleValues;
  }

  async function mutateMeshCellsRemoteColoring(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshCellsRemoteStyle(meshId, {
      coloring: values,
    });
    return result;
  }

  async function mutateMeshCellsRemoteCellStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await mutateMeshCellsRemoteColoring(meshId, {
      cell: values,
    });
    return result;
  }

  return {
    meshCellsRemoteStyle,
    meshCellsRemoteColoring,
    mutateMeshCellsRemoteStyle,
    mutateMeshCellsRemoteColoring,
    mutateMeshCellsRemoteCellStyle,
  };
}
