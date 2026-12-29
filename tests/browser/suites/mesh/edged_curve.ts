// Node imports
// Third party imports
// Local imports
import { defaultDataName, edgedCurveGeodeObjectType } from "#browser_helpers/constants";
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
  openMeshEdgesMenu,
  setMeshEdgesColorWithSlider,
  setMeshEdgesEdgeAttribute,
  setMeshEdgesItem,
  setMeshEdgesNoDataColor,
  setMeshEdgesOpacity,
  setMeshEdgesVertexAttribute,
  setMeshEdgesVisibility,
  setMeshEdgesWidth,
  setMeshPointsColorWithSlider,
  setMeshPointsSize,
  setMeshPointsVisibility,
} from "#browser_helpers/data/index";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_edc3d";
const edgeAttributeName = "test_edge";
const edgeAttributeColorMap = "acton";
const vertexAttributeName = "test_vertex";
const vertexAttributeName2 = "test_vertex2";
const vertexAttributeColorMap = "vikO";
const edgesOpacity = 50;
const edgesWidth = 5;
const pointsSize = 2;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await expandMainObjectTree(window);
  });

  test("highlight", async ({ window, screenshotMask }) => {
    await highlightData(window, edgedCurveGeodeObjectType, defaultDataName);
    screenshotMask.locators = [window.getByTestId("tooltipIdValue")];
  });

  test("viewer context menu", async ({ window }) => {
    const x = 549;
    const y = 210;
    await viewerContextMenu(window, x, y);
  });

  test("info card", async ({ window }) => {
    await setInfoCardVisibility(window, true);
    await expectInfoCard(window, defaultDataName, edgedCurveGeodeObjectType);
  });

  test("points visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setInfoCardVisibility(window, false);
    await setMeshPointsVisibility(window, false);
  });

  test("edge attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVisibility(window, true);
    await setMeshEdgesEdgeAttribute(window, edgeAttributeName, { colorMap: edgeAttributeColorMap });
  });

  test("edge attribute change item to 2", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesItem(window, 1);
  });

  test("edge attribute reopen menu", async ({ window }) => {
    await openMeshEdgesMenu(window);
  });

  test("vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVertexAttribute(window, vertexAttributeName, {
      item: 2,
      colorMap: vertexAttributeColorMap,
    });
  });

  test("vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesNoDataColor(window);
  });

  test("vertex attribute change attribute name", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVertexAttribute(window, vertexAttributeName2);
  });

  test(
    "vertex attribute switch back to first attribute",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setMeshEdgesVertexAttribute(window, vertexAttributeName);
    },
  );

  test("edges color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesColorWithSlider(window);
  });

  test("edges opacity", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesOpacity(window, edgesOpacity);
  });

  test("edges width", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesWidth(window, edgesWidth);
  });

  test("edges visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, false);
  });

  test("points color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, true);
    await setMeshPointsColorWithSlider(window);
  });

  test("points size", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsSize(window, pointsSize);
  });
}

export { registerTests };
