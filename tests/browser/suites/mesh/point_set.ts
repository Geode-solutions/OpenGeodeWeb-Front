// Node imports

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import { POINTS_COLOR, defaultDataName, pointSetGeodeObjectType } from "#browser_helpers/constants";
import {
  expandMainObjectTree,
  highlightData,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  expectInfoCard,
  setInfoCardVisibility,
  viewerContextMenu,
} from "#browser_helpers/viewer_interaction";
import {
  openMeshPointsMenu,
  pickMeshPointsScreenColor,
  setMeshPointsColorInput,
  setMeshPointsNoDataColor,
  setMeshPointsOpacity,
  setMeshPointsSize,
  setMeshPointsVertexAttribute,
  setMeshPointsVisibility,
} from "#browser_helpers/data/index";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_pts3d";
const vertexAttributeName = "test_vertex";
const vertexAttributeName2 = "test_vertex2";
const colorMapName = "vikO";
const pointsOpacity = 15;
const pointsSize = 15;
const screenPixelColor = "#e8590c";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await expandMainObjectTree(window);
  });

  test("highlight", async ({ window, screenshotMask }) => {
    await highlightData(window, pointSetGeodeObjectType, defaultDataName);
    screenshotMask.locators = [window.getByTestId("tooltipIdValue")];
  });

  test("viewer context menu", async ({ window }) => {
    const x = 549;
    const y = 360;
    await viewerContextMenu(window, x, y);
  });

  test("info card", async ({ window }) => {
    await setInfoCardVisibility(window, true);
    await expectInfoCard(window, defaultDataName, pointSetGeodeObjectType);
  });

  test("points visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setInfoCardVisibility(window, false);
    await setMeshPointsVisibility(window, false);
  });

  test("vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVisibility(window, true);
    // Not before: the default black points would not show on it
    await setContrastedBackground(window);
    await setMeshPointsVertexAttribute(window, vertexAttributeName, {
      item: 1,
      colorMap: colorMapName,
    });
  });

  test("vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsNoDataColor(window);
  });

  test("vertex attribute change attribute name", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVertexAttribute(window, vertexAttributeName2);
  });

  test(
    "vertex attribute switch back to first attribute",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setMeshPointsVertexAttribute(window, vertexAttributeName);
    },
  );

  test("vertex attribute reopen menu", async ({ window }) => {
    await openMeshPointsMenu(window);
  });

  test("points color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsColorInput(window, POINTS_COLOR);
  });

  test("points color from the screen", { tag: LIGHT_TAG }, async ({ window }) => {
    await pickMeshPointsScreenColor(window, screenPixelColor);
    await expect(window.getByTestId("colorInput")).toHaveValue("232, 89, 12, 1");
  });

  test("points opacity", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsOpacity(window, pointsOpacity);
  });

  test("points size", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsSize(window, pointsSize);
  });
}

export { registerTests };
