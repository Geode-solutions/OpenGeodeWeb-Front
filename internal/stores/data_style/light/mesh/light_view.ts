import type { ColorRGBA, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import {
  type MeshMainElement,
  meshMainElement,
} from "@ogw_internal/stores/data_style/light/mesh/light_style";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

type HybridViewerStore = ReturnType<typeof useHybridViewerStore>;

// The element a mesh style setter styles; "mesh" for the mesh-wide color
type MeshStyledElement = "mesh" | MeshMainElement;

// The viewer gives the mesh-wide, polyhedra, polygons and cells colors and opacities to the mesh's
// Main actor; points and edges ones only when they are the mesh's main element (a point set, a curve)
function stylesMainActor(meshId: MeshId, element: MeshStyledElement): boolean {
  if (element === "points" || element === "edges") {
    return meshMainElement(meshId) === element;
  }
  return true;
}

// Called once the viewer applied the color, so the light view looks the same
function showMeshColor(
  hybridViewerStore: HybridViewerStore,
  meshId: MeshId,
  element: MeshStyledElement,
  color: ColorRGBA,
): void {
  if (stylesMainActor(meshId, element)) {
    hybridViewerStore.setMeshColor(meshId, color);
  }
}

// Called once the viewer applied the opacity, so the light view looks the same
function showMeshOpacity(
  hybridViewerStore: HybridViewerStore,
  meshId: MeshId,
  element: MeshStyledElement,
  opacity: Opacity,
): void {
  if (stylesMainActor(meshId, element)) {
    hybridViewerStore.setOpacity(meshId, opacity);
  }
}

// Called once the viewer applied the visibility: polygons, cells and polyhedra show or hide the whole mesh,
// Points and edges only when they are its main element
function showMeshVisibility(
  hybridViewerStore: HybridViewerStore,
  meshId: MeshId,
  element: MeshStyledElement,
  visibility: Visibility,
): void {
  if (stylesMainActor(meshId, element)) {
    hybridViewerStore.setVisibility(meshId, visibility);
  }
}

export { showMeshColor, showMeshOpacity, showMeshVisibility };
