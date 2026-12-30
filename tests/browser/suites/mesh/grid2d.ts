// Node imports

// Third party imports

// Local imports
import {
  EDGES_COLOR,
  FILL_COLOR,
  POINTS_COLOR,
  defaultDataName,
  rgd2dGeodeObjectType,
} from "#browser_helpers/constants";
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
  openMeshCellsMenu,
  setMeshCellsCellAttribute,
  setMeshCellsColorInput,
  setMeshCellsColorMap,
  setMeshCellsItem,
  setMeshCellsNoDataColor,
  setMeshCellsOpacity,
  setMeshCellsVertexAttribute,
  setMeshCellsVisibility,
  setMeshEdgesColorInput,
  setMeshEdgesVisibility,
  setMeshEdgesWidth,
  setMeshPointsColorInput,
  setMeshPointsSize,
  setMeshPointsVisibility,
} from "#browser_helpers/data/index";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_rgd2d";
const cellAttributeName = "test_cell";
const vertexAttributeName = "test_vertex";
const vertexAttributeName2 = "test_vertex2";
const colorMapName = "vikO";
const cellsOpacity = 15;
const pointsSize = 15;
const edgesWidth = 5;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    test.slow();
    await loadTestDatas(window, [inputFilename]);
    await setContrastedBackground(window);
    await expandMainObjectTree(window);
  });

  test("highlight", async ({ window, screenshotMask }) => {
    await highlightData(window, rgd2dGeodeObjectType, defaultDataName);
    screenshotMask.locators = [window.getByTestId("tooltipIdValue")];
  });

  test("viewer context menu", async ({ window }) => {
    const x = 549;
    const y = 360;
    await viewerContextMenu(window, x, y);
  });

  test("info card", async ({ window }) => {
    await setInfoCardVisibility(window, true);
    await expectInfoCard(window, defaultDataName, rgd2dGeodeObjectType);
  });

  test("points visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setInfoCardVisibility(window, false);
    await setMeshPointsVisibility(window, true);
  });

  test("cell attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsCellAttribute(window, cellAttributeName, { item: 1 });
  });

  test("cell attribute change colormap", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsColorMap(window, colorMapName);
  });

  test("cell attribute change item to 1", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsItem(window, 0);
  });

  test("cell attribute change item to 2", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsItem(window, 1);
  });

  test("cell attribute reopen menu", async ({ window }) => {
    await openMeshCellsMenu(window);
  });

  test("vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVisibility(window, false);
    await setMeshCellsVertexAttribute(window, vertexAttributeName, {
      item: 1,
      colorMap: colorMapName,
    });
  });

  test("vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsNoDataColor(window);
  });

  test("vertex attribute change attribute name", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsVertexAttribute(window, vertexAttributeName2);
  });

  test(
    "vertex attribute switch back to first attribute",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setMeshCellsVertexAttribute(window, vertexAttributeName);
    },
  );

  test("vertex attribute reopen menu", async ({ window }) => {
    await openMeshCellsMenu(window);
  });

  test("cells color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsColorInput(window, FILL_COLOR);
  });

  test("points color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsColorInput(window, POINTS_COLOR);
  });

  test("edges color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesColorInput(window, EDGES_COLOR);
  });

  test("cells opacity", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshCellsOpacity(window, cellsOpacity);
  });

  test("points size", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsSize(window, pointsSize);
  });

  test("edges width", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesWidth(window, edgesWidth);
  });

  test("edges visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, false);
  });

  test("cells visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, true);
    await setMeshCellsVisibility(window, false);
  });
}

export { registerTests };
