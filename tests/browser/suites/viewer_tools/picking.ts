// What is under the mouse: the ruler, the menu of the overlapping objects and the highlight on hover

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  brepGeodeObjectType,
  defaultDataName,
  rgd3dGeodeObjectType,
} from "#browser_helpers/constants";
import {
  clearRuler,
  ensureHighlightMenuOpen,
  resetCamera,
  selectCameraOrientation,
  setRulerPointInput,
  toggleCameraOrientation,
  toggleRuler,
  toggleRulerSnap,
} from "#browser_helpers/camera_interaction";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  dragContextMenu,
  getHybridViewerCanvas,
  getHybridViewerCanvasBoundingBox,
  hoverViewer,
  stabilizeHoverTooltip,
  viewerContextMenu,
} from "#browser_helpers/viewer_interaction";
import {
  expandGeodeObjectType,
  expandMainObjectTree,
  focusObjectInTree,
  getMainObjectTree,
  showObjectInTree,
} from "#browser_helpers/object_trees/main_object_tree";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";
import { setColor } from "#browser_helpers/data/helpers/color";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";
import { setMeshEdgesVisibility } from "#browser_helpers/data/index";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const rgd3dFilename = "grid.og_rgd3d";
const TARGET_TOP = 100;
const RULER_POINT_2_X = 1.8;
const RULER_POINT_2_Y = 16.8;
const RULER_POINT_2_Z = 44.9;
const RULER_SNAP_X_RATIO = 0.5;
const RULER_SNAP_POINT_1_Y_RATIO = 0.35;
const RULER_SNAP_POINT_2_Y_RATIO = 0.65;
const OVERLAP_Y_RATIO = 0.3;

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

  test("grid edges visibility", async ({ window }) => {
    const box = await getHybridViewerCanvasBoundingBox(getHybridViewerCanvas(window));
    await viewerContextMenu(window, box.width / 2, box.height / 2);
    await setMeshEdgesVisibility(window, true);
    await moveMouseOutOfTheWay(window);
  });

  test("ruler tool pick point 1 and manual point 2", async ({ window }) => {
    await window.keyboard.press("Escape");
    await toggleRuler(window);
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    await hybridViewerCanvas.click({
      position: { x: box.width / 2, y: box.height / 2 },
    });
    await waitForActionSettled(window);
    await setRulerPointInput(window, 2, [RULER_POINT_2_X, RULER_POINT_2_Y, RULER_POINT_2_Z]);
    await moveMouseOutOfTheWay(window);
  });

  test("ruler tool pick vertex snap points", async ({ window }) => {
    await clearRuler(window);
    await toggleRuler(window);
    await toggleRulerSnap(window);
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    await hybridViewerCanvas.click({
      position: {
        x: box.width * RULER_SNAP_X_RATIO,
        y: box.height * RULER_SNAP_POINT_1_Y_RATIO,
      },
    });
    await waitForActionSettled(window);
    await hybridViewerCanvas.click({
      position: {
        x: box.width * RULER_SNAP_X_RATIO,
        y: box.height * RULER_SNAP_POINT_2_Y_RATIO,
      },
    });
    await moveMouseOutOfTheWay(window);
  });

  test("overlapping objects context menu", async ({ window }) => {
    await toggleRuler(window);
    await clearRuler(window);
    // From X-, the BRep is in front of the grid: once focused, the grid is behind its upper part
    await toggleCameraOrientation(window);
    await selectCameraOrientation(window, "X-");
    await toggleCameraOrientation(window);
    await focusObjectInTree(window, brepGeodeObjectType, defaultDataName);
    const box = await getHybridViewerCanvasBoundingBox(getHybridViewerCanvas(window));
    await viewerContextMenu(window, box.width / 2, box.height * OVERLAP_Y_RATIO);

    await expect(window.locator(".intermediate-picker-item")).toHaveCount(2);
  });

  test("select regulargrid3d and change color", async ({ window }) => {
    await window
      .locator(".intermediate-picker-item")
      .filter({ hasText: rgd3dGeodeObjectType })
      .first()
      .click();
    await waitForActionSettled(window);
    await setColor(window, "meshCellsMenu");
  });

  test("overlapping objects context menu at top", async ({ window }) => {
    await dragContextMenu(window, { targetY: TARGET_TOP });
  });

  test("visibility off grid and expand brep focus", async ({ window }) => {
    await closeAllMenus(window);
    await expandGeodeObjectType(window, rgd3dGeodeObjectType);
    await hideObjectInTree(window, rgd3dGeodeObjectType, "grid", getMainObjectTree(window));
    await focusObjectInTree(window, brepGeodeObjectType, defaultDataName);
    await moveMouseOutOfTheWay(window);
  });

  test("cells hover highlight", async ({ window }) => {
    await showObjectInTree(window, "BRep");
    await hideObjectInTree(window, "RegularGrid3D", undefined, getMainObjectTree(window));
    await resetCamera(window);
    await ensureHighlightMenuOpen(window, "highlightOnHoverCellsButton");
    await window.getByTestId("highlightOnHoverCellsButton").click();
    await waitForActionSettled(window);
    await hoverViewer(window);
    await stabilizeHoverTooltip(window);
  });

  test("points hover highlight", async ({ window }) => {
    await ensureHighlightMenuOpen(window, "highlightOnHoverPointsButton");
    await window.getByTestId("highlightOnHoverPointsButton").click();
    await waitForActionSettled(window);
    await hoverViewer(window);
    await stabilizeHoverTooltip(window);
  });

  test("highlight cells on grid", async ({ window }) => {
    await window.getByTestId("hoverHighlightChip").click();
    await waitForActionSettled(window);
    await showObjectInTree(window, "RegularGrid3D");
    await hideObjectInTree(window, "BRep", undefined, getMainObjectTree(window));
    await resetCamera(window);
    await ensureHighlightMenuOpen(window, "highlightOnHoverCellsButton");
    await window.getByTestId("highlightOnHoverCellsButton").click();
    await waitForActionSettled(window);
    await hoverViewer(window);
    await stabilizeHoverTooltip(window);
  });

  test("highlight points on grid", async ({ window }) => {
    await window.getByTestId("highlightOnHoverButton").click();
    await waitForActionSettled(window);
    await ensureHighlightMenuOpen(window, "highlightOnHoverPointsButton");
    await window.getByTestId("highlightOnHoverPointsButton").click();
    await waitForActionSettled(window);
    await hoverViewer(window);
    await stabilizeHoverTooltip(window);
  });
}

export { registerTests };
