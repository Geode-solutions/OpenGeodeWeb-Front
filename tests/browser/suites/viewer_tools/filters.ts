// The shrink, threshold and exploded view filters

// Local imports
import {
  addThreshold,
  removeExplodeFilter,
  removeShrinkFilter,
  removeThresholdFilter,
  resetCamera,
  resetExplodeFilter,
  resetShrinkFilter,
  resetThresholdFilter,
  selectThresholdBlockPolyhedron,
  selectThresholdCardAttribute,
  selectThresholdCellAttribute,
  setExplodeFactor,
  setExplodeFilterOpen,
  setShrinkDatasetSelected,
  setShrinkFactor,
  setShrinkFilterOpen,
  setShrinkTargetAllVisible,
  setThresholdFilterOpen,
  setThresholdMinimum,
} from "#browser_helpers/camera_interaction";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  expandMainObjectTree,
  getMainObjectTree,
  showObjectInTree,
} from "#browser_helpers/object_trees/main_object_tree";
import { defaultDataName } from "#browser_helpers/constants";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const rgd3dFilename = "grid.og_rgd3d";
const structuralModelFilename = "test.og_strm";
const cellAttributeName = "test_cell";
const polyhedronAttributeName = "test_polyhedron";
const vertexAttributeName = "test_vertex";
const CUSTOM_SHRINK_FACTOR = 0.5;
const CUSTOM_EXPLODE_FACTOR = 0.5;
const THRESHOLD_MINIMUM = 0;
// The grid is 15 cells deep: most of them must go to see through it
const CELL_THRESHOLD_MINIMUM = 97;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await loadTestDatas(window, [rgd3dFilename]);
    await expandMainObjectTree(window);
    await resetCamera(window);
    await setContrastedBackground(window);
  });

  test("open shrink filter tool", async ({ window }) => {
    await setShrinkFilterOpen(window, true);
  });

  // The BRep is tiny next to the grid: it fills the viewer alone, for its changes to be visible
  test("shrink filter factor 50 percent", async ({ window }) => {
    await hideObjectInTree(window, "RegularGrid3D", undefined, getMainObjectTree(window));
    await resetCamera(window);
    await setShrinkTargetAllVisible(window, false);
    await setShrinkDatasetSelected(window, "test", true);
    await setShrinkFactor(window, CUSTOM_SHRINK_FACTOR);
  });

  test("shrink filter reset", async ({ window }) => {
    await resetShrinkFilter(window);
  });

  test("threshold filter mesh cell attribute", async ({ window }) => {
    await setShrinkFilterOpen(window, true);
    await removeShrinkFilter(window);
    await closeAllMenus(window);
    await showObjectInTree(window, "RegularGrid3D");
    await resetCamera(window);
    await setThresholdFilterOpen(window, true);
    await selectThresholdCellAttribute(window, "grid", cellAttributeName);
    await setThresholdMinimum(window, CELL_THRESHOLD_MINIMUM);
    await moveMouseOutOfTheWay(window);
  });

  test("threshold filter reset", async ({ window }) => {
    await resetThresholdFilter(window);
    await moveMouseOutOfTheWay(window);
  });

  test("threshold filter model block polyhedron attribute", async ({ window }) => {
    await hideObjectInTree(window, "RegularGrid3D", undefined, getMainObjectTree(window));
    await resetCamera(window);
    await selectThresholdBlockPolyhedron(window, defaultDataName, polyhedronAttributeName);
    await setThresholdMinimum(window, THRESHOLD_MINIMUM);
    await moveMouseOutOfTheWay(window);
  });

  test("threshold filter model block multiple attributes", async ({ window }) => {
    await addThreshold(window);
    await selectThresholdCardAttribute(window, "Block vertex attribute", vertexAttributeName, 1);
    await setThresholdMinimum(window, THRESHOLD_MINIMUM, 1);
    await moveMouseOutOfTheWay(window);
  });

  test("threshold filter remove", async ({ window }) => {
    await setThresholdFilterOpen(window, true);
    await removeThresholdFilter(window);
    await closeAllMenus(window);
    await moveMouseOutOfTheWay(window);
  });

  // The exploded view moves the blocks apart: the BRep has a single one
  test("exploded view open on structural model", async ({ window }) => {
    await loadTestDatas(window, [structuralModelFilename]);
    await hideObjectInTree(window, "BRep", undefined, getMainObjectTree(window));
    await setExplodeFilterOpen(window, true);
    await resetCamera(window);
  });

  test("exploded view factor change", async ({ window }) => {
    await setExplodeFactor(window, CUSTOM_EXPLODE_FACTOR);
    await resetCamera(window);
  });

  test("exploded view remove", async ({ window }) => {
    await setExplodeFilterOpen(window, true);
    await resetExplodeFilter(window);
    await removeExplodeFilter(window);
    await setExplodeFilterOpen(window, false);
    await resetCamera(window);
  });
}

export { registerTests };
