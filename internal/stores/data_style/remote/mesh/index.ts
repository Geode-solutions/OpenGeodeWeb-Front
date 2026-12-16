import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { AttributeTimeStep } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// Local imports
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteMeshBaseStyle } from "./base_style";
import { useRemoteMeshCellsStyle } from "./cells";
import { useRemoteMeshEdgesStyle } from "./edges";
import { useRemoteMeshPointsStyle } from "./points";
import { useRemoteMeshPolygonsStyle } from "./polygons";
import { useRemoteMeshPolyhedraStyle } from "./polyhedra";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// oxlint-disable-next-line max-lines-per-function
export function useRemoteMeshStyle(viewerId: ViewerId): {
  meshRemoteVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshRemoteVisibility: (meshId: MeshId, visibility: Visibility) => Promise<unknown>;
  meshRemoteColor: (meshId: MeshId) => ColorRGBA | undefined;
  setMeshRemoteColor: (meshId: MeshId, color: ColorRGBA) => Promise<unknown>;
  applyMeshRemoteStyle: (meshId: MeshId) => Promise<unknown[]>;
} & ReturnType<typeof useRemoteMeshPointsStyle> &
  ReturnType<typeof useRemoteMeshEdgesStyle> &
  ReturnType<typeof useRemoteMeshCellsStyle> &
  ReturnType<typeof useRemoteMeshPolygonsStyle> &
  ReturnType<typeof useRemoteMeshPolyhedraStyle> {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const { meshRemoteVisibility, setMeshRemoteVisibility, meshRemoteColor, setMeshRemoteColor } =
    useRemoteMeshBaseStyle(viewerId);
  const meshPointsRemoteStyle = useRemoteMeshPointsStyle(viewerId);
  const meshEdgesRemoteStyle = useRemoteMeshEdgesStyle(viewerId);
  const meshCellsRemoteStyle = useRemoteMeshCellsStyle(viewerId);
  const meshPolygonsRemoteStyle = useRemoteMeshPolygonsStyle(viewerId);
  const meshPolyhedraRemoteStyle = useRemoteMeshPolyhedraStyle(viewerId);

  const pointsCard = {
    key: "points",
    name: meshPointsRemoteStyle.meshPointsRemoteVertexAttributeName,
    active: meshPointsRemoteStyle.meshPointsRemoteActiveColoring,
    setActive: meshPointsRemoteStyle.setMeshPointsRemoteActiveColoring,
    setTimeStep: meshPointsRemoteStyle.setMeshPointsRemoteVertexAttributeTimeStep,
  };
  const edgesCard = {
    key: "edges",
    name: meshEdgesRemoteStyle.meshEdgesRemoteVertexAttributeName,
    active: meshEdgesRemoteStyle.meshEdgesRemoteActiveColoring,
    setActive: meshEdgesRemoteStyle.setMeshEdgesRemoteActiveColoring,
    setTimeStep: meshEdgesRemoteStyle.setMeshEdgesRemoteVertexAttributeTimeStep,
  };
  const cellsCard = {
    key: "cells",
    name: meshCellsRemoteStyle.meshCellsRemoteVertexAttributeName,
    active: meshCellsRemoteStyle.meshCellsRemoteActiveColoring,
    setActive: meshCellsRemoteStyle.setMeshCellsRemoteActiveColoring,
    setTimeStep: meshCellsRemoteStyle.setMeshCellsRemoteVertexAttributeTimeStep,
  };
  const polygonsCard = {
    key: "polygons",
    name: meshPolygonsRemoteStyle.meshPolygonsRemoteVertexAttributeName,
    active: meshPolygonsRemoteStyle.meshPolygonsRemoteActiveColoring,
    setActive: meshPolygonsRemoteStyle.setMeshPolygonsRemoteActiveColoring,
    setTimeStep: meshPolygonsRemoteStyle.setMeshPolygonsRemoteVertexAttributeTimeStep,
  };
  const polyhedraCard = {
    key: "polyhedra",
    name: meshPolyhedraRemoteStyle.meshPolyhedraRemoteVertexAttributeName,
    active: meshPolyhedraRemoteStyle.meshPolyhedraRemoteActiveColoring,
    setActive: meshPolyhedraRemoteStyle.setMeshPolyhedraRemoteActiveColoring,
    setTimeStep: meshPolyhedraRemoteStyle.setMeshPolyhedraRemoteVertexAttributeTimeStep,
  };
  const vertexCards = [pointsCard, edgesCard, cellsCard, polygonsCard, polyhedraCard];

  // The vertex series is shared by all the cards: re-render the other cards showing it
  function sharedVertexTimeStep(
    card: (typeof vertexCards)[number],
  ): (meshId: MeshId, timeStep: AttributeTimeStep) => Promise<unknown> {
    return async (meshId, timeStep) => {
      const result = await card.setTimeStep(meshId, timeStep);
      const name = card.name(meshId);
      const style = dataStyleState.getStyle(meshId);
      const others = vertexCards.filter(
        (other) =>
          other !== card &&
          style[other.key] !== undefined &&
          other.active(meshId) === "vertex" &&
          other.name(meshId) === name,
      );
      if (name !== undefined) {
        await Promise.all(
          others.map(async (other) => {
            await other.setActive(meshId, "vertex");
          }),
        );
      }
      return result;
    };
  }

  // The viewer shows or hides the whole mesh with the visibility of its main element: a hidden mesh is hidden last
  async function applyMeshRemoteStyle(meshId: MeshId): Promise<unknown[]> {
    const style = dataStyleState.getStyle(meshId);
    const promise_array: unknown[] = [];
    for (const key of Object.keys(style)) {
      if (key === "visibility") {
        promise_array.push(
          whenDefined(style.visibility, async (visibility) => {
            const applied = await setMeshRemoteVisibility(meshId, visibility);
            return applied;
          }),
        );
      } else if (key === "color") {
        promise_array.push(
          whenDefined(meshRemoteColor(meshId), async (color) => {
            const applied = await setMeshRemoteColor(meshId, color);
            return applied;
          }),
        );
      } else if (key === "points") {
        promise_array.push(meshPointsRemoteStyle.applyMeshPointsRemoteStyle(meshId));
      } else if (key === "edges") {
        promise_array.push(meshEdgesRemoteStyle.applyMeshEdgesRemoteStyle(meshId));
      } else if (key === "cells") {
        promise_array.push(meshCellsRemoteStyle.applyMeshCellsRemoteStyle(meshId));
      } else if (key === "polygons") {
        promise_array.push(meshPolygonsRemoteStyle.applyMeshPolygonsRemoteStyle(meshId));
      } else if (key === "polyhedra") {
        promise_array.push(meshPolyhedraRemoteStyle.applyMeshPolyhedraRemoteStyle(meshId));
      } else if (
        key === "corners" ||
        key === "lines" ||
        key === "surfaces" ||
        key === "blocks" ||
        key === "attributes" ||
        key === "timeSteps" ||
        key === "data_id" ||
        key === "viewer_id"
      ) {
        // These keys are either handled elsewhere or not applicable to mesh objects
        continue;
      } else {
        throw new Error(`Unknown mesh key: ${key}`);
      }
    }
    const results = await Promise.all(promise_array);
    if (style.visibility === false) {
      await setMeshRemoteVisibility(meshId, false);
    }
    return results;
  }

  return {
    meshRemoteVisibility,
    setMeshRemoteVisibility,
    meshRemoteColor,
    setMeshRemoteColor,
    applyMeshRemoteStyle,
    ...meshPointsRemoteStyle,
    ...meshEdgesRemoteStyle,
    ...meshCellsRemoteStyle,
    ...meshPolygonsRemoteStyle,
    ...meshPolyhedraRemoteStyle,
    setMeshPointsRemoteVertexAttributeTimeStep: sharedVertexTimeStep(pointsCard),
    setMeshEdgesRemoteVertexAttributeTimeStep: sharedVertexTimeStep(edgesCard),
    setMeshCellsRemoteVertexAttributeTimeStep: sharedVertexTimeStep(cellsCard),
    setMeshPolygonsRemoteVertexAttributeTimeStep: sharedVertexTimeStep(polygonsCard),
    setMeshPolyhedraRemoteVertexAttributeTimeStep: sharedVertexTimeStep(polyhedraCard),
  };
}
