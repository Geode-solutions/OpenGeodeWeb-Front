// The clipping planes and the slices

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  addClippingPlane,
  addSlice,
  expectFirstPlaneOrigin,
  invertPlaneNormal,
  setClippingDatasetSelected,
  setClippingPlanesOpen,
  setPlaneNormal,
  setPlaneOpacity,
  setPlaneOrigin,
  setSliceAxis,
  setSliceEnabled,
  setSliceIndex,
  setTargetAllVisible,
} from "#browser_helpers/clipping_planes_interaction";
import {
  ensureHighlightMenuOpen,
  resetCamera,
  selectCameraOrientation,
  toggleCameraOrientation,
} from "#browser_helpers/camera_interaction";
import {
  expandMainObjectTree,
  getMainObjectTree,
  showObjectInTree,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  getHybridViewerCanvas,
  getHybridViewerCanvasBoundingBox,
  hoverViewer,
  stabilizeHoverTooltip,
} from "#browser_helpers/viewer_interaction";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const rgd3dFilename = "grid.og_rgd3d";
const CUSTOM_NORMAL_VALUE = -0.2;
const CUSTOM_NORMAL_VALUE_X = -0.15;
const CUSTOM_NORMAL_VALUE_Y = -0.9;
const CUSTOM_NORMAL_VALUE_Z = 0.41;
const CUSTOM_PLANE_OPACITY = 0.6;
// The BRep is the unit cube: a custom origin inside it, away from its center
const BREP_CENTER = 0.5;
const CUSTOM_ORIGIN_X = 0.25;
const CUSTOM_ORIGIN_Z = 0.75;
const CUSTOM_SLICE_INDEX = 5;
// Below the center, on the side kept by the clipping plane
const HOVER_Y_RATIO = 0.6;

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

  test("open clipping planes tool", async ({ window }) => {
    await setClippingPlanesOpen(window, true);
  });

  test("clipping planes invert normal", async ({ window }) => {
    await invertPlaneNormal(window, 0);
  });

  test("clipping planes custom origin and normal values", async ({ window }) => {
    await setPlaneNormal(window, 0, [CUSTOM_NORMAL_VALUE, 1, CUSTOM_NORMAL_VALUE]);
  });

  test("clipping planes target specific brep dataset", async ({ window }) => {
    await setTargetAllVisible(window, false);
    await setClippingDatasetSelected(window, "test", true);
    await hideObjectInTree(window, "RegularGrid3D", undefined, getMainObjectTree(window));
    await resetCamera(window);
  });

  test("clipping planes custom origin kept when changing the targets", async ({ window }) => {
    const brepCenter = [BREP_CENTER, BREP_CENTER, BREP_CENTER];
    const customOrigin = [CUSTOM_ORIGIN_X, BREP_CENTER, CUSTOM_ORIGIN_Z];

    await expectFirstPlaneOrigin(window, brepCenter);

    await setPlaneOrigin(window, 0, customOrigin);
    await setTargetAllVisible(window, true);

    await expectFirstPlaneOrigin(window, customOrigin);

    await setTargetAllVisible(window, false);

    await expectFirstPlaneOrigin(window, customOrigin);

    // Back to the BRep center: the next tests start from the same plane
    await setPlaneOrigin(window, 0, brepCenter);
    await moveMouseOutOfTheWay(window);
  });

  test("clipping planes hover highlight on cell", async ({ window }) => {
    await setClippingPlanesOpen(window, false);
    await toggleCameraOrientation(window);
    await selectCameraOrientation(window, "Y+");
    await ensureHighlightMenuOpen(window, "highlightOnHoverCellsButton");
    await window.getByTestId("highlightOnHoverCellsButton").click();
    await waitForActionSettled(window);
    const box = await getHybridViewerCanvasBoundingBox(getHybridViewerCanvas(window));
    await hoverViewer(window, { x: box.width / 2, y: box.height * HOVER_Y_RATIO });
    await stabilizeHoverTooltip(window);
  });

  test("clipping planes add second plane", async ({ window }) => {
    await window.keyboard.press("Escape");
    await setClippingPlanesOpen(window, true);
    await addClippingPlane(window);
  });

  test("clipping planes multiple planes and datas", async ({ window }) => {
    await setClippingPlanesOpen(window, false);
    await toggleCameraOrientation(window);
    await selectCameraOrientation(window, "X-");
    await showObjectInTree(window, "RegularGrid3D");
    await resetCamera(window);
    await setClippingPlanesOpen(window, true);
    await setClippingDatasetSelected(window, "grid", true);
    await setPlaneNormal(window, 0, [1, 0, 0]);
    await setPlaneNormal(window, 1, [
      CUSTOM_NORMAL_VALUE_X,
      CUSTOM_NORMAL_VALUE_Y,
      CUSTOM_NORMAL_VALUE_Z,
    ]);
    await resetCamera(window);
  });

  test("clipping planes opacity", async ({ window }) => {
    await setPlaneOpacity(window, 0, CUSTOM_PLANE_OPACITY);
    await setPlaneOpacity(window, 1, 1);
  });

  test("clipping planes slice hidden for mixed datasets", async ({ window }) => {
    await expect(window.getByTestId("sliceSwitch")).toHaveCount(0);
  });

  test("clipping planes slice on grid", async ({ window }) => {
    await setClippingDatasetSelected(window, "test", false);
    await setSliceEnabled(window, true);
  });

  test("clipping planes slice index", async ({ window }) => {
    await setSliceIndex(window, CUSTOM_SLICE_INDEX);
  });

  test("clipping planes slice YZ axis", async ({ window }) => {
    await setSliceAxis(window, "YZ");
  });

  test("clipping planes add second slice", async ({ window }) => {
    await addSlice(window);
    await setSliceAxis(window, "XY", 1);
    await setSliceIndex(window, CUSTOM_SLICE_INDEX, 1);
  });
}

export { registerTests };
