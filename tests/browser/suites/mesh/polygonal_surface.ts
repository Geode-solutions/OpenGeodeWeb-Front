// Node imports

// Third party imports
import {
  EDGES_COLOR,
  FILL_COLOR,
  POINTS_COLOR,
  defaultDataName,
  polygonalSurfaceGeodeObjectType,
} from "#browser_helpers/constants";
import {
  closeAllMenus,
  closeFeedbackSnackbar,
  moveMouseOutOfTheWay,
} from "#browser_helpers/app_interaction";
import {
  closeObjectsTree,
  expandMainObjectTree,
  highlightData,
  openObjectsTree,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  expectInfoCard,
  setInfoCardVisibility,
  viewerContextMenu,
  viewerQuickColormap,
} from "#browser_helpers/viewer_interaction";
import {
  openMeshPolygonsMenu,
  setMeshEdgesColorInput,
  setMeshEdgesVertexAttribute,
  setMeshEdgesVisibility,
  setMeshEdgesWidth,
  setMeshPointsColorInput,
  setMeshPointsSize,
  setMeshPointsVertexAttribute,
  setMeshPointsVisibility,
  setMeshPolygonsColorInput,
  setMeshPolygonsColorMap,
  setMeshPolygonsItem,
  setMeshPolygonsNoDataColor,
  setMeshPolygonsOpacity,
  setMeshPolygonsPolygonAttribute,
  setMeshPolygonsTextures,
  setMeshPolygonsVertexAttribute,
  setMeshPolygonsVisibility,
} from "#browser_helpers/data/index";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";
import { setQuickColorMap } from "#browser_helpers/data/helpers/attribute";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_psf3d";
const polygonAttributeName = "test_polygon";
const vertexAttributeName = "test_vertex";
const vertexAttributeName2 = "test_vertex2";
const colorMapName = "vikO";
const polygonsOpacity = 20;
const pointsSize = 15;
const edgesWidth = 5;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await setContrastedBackground(window);
    await expandMainObjectTree(window);
  });

  test("highlight", async ({ window, screenshotMask }) => {
    await highlightData(window, polygonalSurfaceGeodeObjectType, defaultDataName);
    screenshotMask.locators = [window.getByTestId("tooltipIdValue")];
  });

  test("viewer context menu", async ({ window }) => {
    const x = 549;
    const y = 360;
    await viewerContextMenu(window, x, y);
  });

  test("info card", async ({ window }) => {
    await setInfoCardVisibility(window, true);
    await expectInfoCard(window, defaultDataName, polygonalSurfaceGeodeObjectType);
  });

  test("points visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setInfoCardVisibility(window, false);
    await setMeshPointsVisibility(window, true);
  });

  test("polygon attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVisibility(window, false);
    await setMeshPolygonsPolygonAttribute(window, polygonAttributeName);
  });

  test("polygon attribute change colormap", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsColorMap(window, colorMapName);
  });

  test("polygon attribute reopen menu", async ({ window }) => {
    await openMeshPolygonsMenu(window);
  });

  test("quick colormap picker change colormap", { tag: LIGHT_TAG }, async ({ window }) => {
    await window.keyboard.press("Escape");
    await closeObjectsTree(window);
    await waitForActionSettled(window);

    await viewerQuickColormap(window);
    await setQuickColorMap(window, colorMapName);
    await moveMouseOutOfTheWay(window);
  });

  test("quick colormap picker change range", { tag: LIGHT_TAG }, async ({ window }) => {
    await window.keyboard.press("Escape");
    await closeObjectsTree(window);
    await waitForActionSettled(window);
    await viewerQuickColormap(window);
    const minInput = window
      .getByTestId("attributeMinInput")
      .filter({ visible: true })
      .first()
      .locator("input");
    await minInput.fill("0.2");
    await minInput.press("Enter");
    await waitForActionSettled(window);
    await moveMouseOutOfTheWay(window);
  });

  test("vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await openObjectsTree(window);
    await moveMouseOutOfTheWay(window);
    await setMeshPolygonsVertexAttribute(window, vertexAttributeName, {
      item: 2,
      colorMap: colorMapName,
    });
  });

  test("vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsNoDataColor(window);
  });

  test("vertex attribute change item to 1", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsItem(window, 0);
  });

  test("vertex attribute change item to 2", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsItem(window, 1);
  });

  test("vertex attribute change attribute name", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsVertexAttribute(window, vertexAttributeName2);
  });

  test(
    "vertex attribute switch back to first attribute",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setMeshPolygonsVertexAttribute(window, vertexAttributeName);
    },
  );

  test("vertex attribute reopen menu", async ({ window }) => {
    await openMeshPolygonsMenu(window);
  });

  test("polygons color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsColorInput(window, FILL_COLOR);
  });

  test("points color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsColorInput(window, POINTS_COLOR);
  });

  test("edges color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesColorInput(window, EDGES_COLOR);
  });

  test("polygons opacity", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsOpacity(window, polygonsOpacity);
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

  test("polygons visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, true);
    await setMeshPolygonsVisibility(window, false);
  });

  test("polygons textures", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsVisibility(window, true);
    await setMeshPolygonsTextures(window);
    await closeFeedbackSnackbar(window);
  });

  test("points vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVertexAttribute(window, vertexAttributeName, { colorMap: colorMapName });
  });

  test("edges vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVertexAttribute(window, vertexAttributeName, { colorMap: colorMapName });
  });
}

export { registerTests };
