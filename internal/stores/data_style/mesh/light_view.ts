import type { MeshId } from "@ogw_front/types/identifiers";
import type { MeshStyleChange } from "@ogw_internal/stores/hybrid_viewer/scene_styles";
import { meshMainElement } from "@ogw_internal/stores/data_style/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The element a mesh style setter styles; "mesh" for the mesh-wide color
type MeshStyledElement = "mesh" | "polyhedra" | "polygons" | "cells" | "edges" | "points";

// The viewer gives the mesh-wide, polyhedra, polygons and cells colors and opacities to the mesh's
// Main actor; points and edges ones only when they are the mesh's main element (a point set, a curve)
function stylesMainActor(meshId: MeshId, element: MeshStyledElement): boolean {
  if (element === "points" || element === "edges") {
    return meshMainElement(meshId) === element;
  }
  return true;
}

// Called once the viewer applied the change, so the light view looks the same
function showMeshColorChange(
  meshId: MeshId,
  element: MeshStyledElement,
  change: Pick<MeshStyleChange, "color" | "opacity">,
): void {
  if (stylesMainActor(meshId, element)) {
    useHybridViewerStore().setMeshStyle(meshId, change);
  }
}

// The viewer gives the points size and edges width to the main actor of every mesh
function showMeshSizeChange(
  meshId: MeshId,
  change: Pick<MeshStyleChange, "pointSize" | "lineWidth">,
): void {
  useHybridViewerStore().setMeshStyle(meshId, change);
}

export { showMeshColorChange, showMeshSizeChange };
