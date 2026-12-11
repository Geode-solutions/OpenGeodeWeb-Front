// Node imports

// Third party imports

// Local imports
import { brepGeodeObjectType, defaultDataName } from "#browser_helpers/constants";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  closeObjectsTree,
  expandMainObjectTree,
  openDataContextMenu,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  expandMeshComponentType,
  getModelComponentsObjectTree,
  openModelComponentContextMenu,
  openModelComponentsTree,
} from "#browser_helpers/object_trees/model_components_object_tree";
import {
  getHybridViewerCanvas,
  getHybridViewerCanvasBoundingBox,
  viewerContextMenu,
} from "#browser_helpers/viewer_interaction";
import {
  setModelComponentsPointsColor,
  setModelComponentsPointsSize,
  setModelComponentsPointsVertexAttribute,
  setModelComponentsPointsVisibility,
} from "#browser_helpers/data/index";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const vertexAttributeName = "test_vertex";
const blockVertexAttributeName = "test_vertex2";
const allComponentsPointsSize = 6;
const componentPointsSize = 15;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load brep and open model components", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await expandMainObjectTree(window);
    await openModelComponentsTree(window, brepGeodeObjectType, defaultDataName);
    await moveMouseOutOfTheWay(window);
  });

  test("all components points from object tree", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await openDataContextMenu(window, brepGeodeObjectType, defaultDataName);
    await setModelComponentsPointsVisibility(window, "modelPointsComponentsOptions", true);
    await setModelComponentsPointsSize(
      window,
      "modelPointsComponentsOptions",
      allComponentsPointsSize,
    );
    await setModelComponentsPointsColor(window, "modelPointsComponentsOptions");
    await moveMouseOutOfTheWay(window);
  });

  test(
    "surfaces points vertex attribute from components tree",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await closeAllMenus(window);
      await getModelComponentsObjectTree(window)
        .locator(".tree-row-wrapper", { hasText: "Surfaces" })
        .locator(".tree-item-label")
        .first()
        .click({ button: "right" });
      await waitForActionSettled(window);
      await setModelComponentsPointsVertexAttribute(
        window,
        "modelPointsComponentTypeOptions",
        vertexAttributeName,
        { colorMap: "vikO" },
      );
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "one surface points size and color from components tree",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await expandMeshComponentType(window, "Surfaces");
      await openModelComponentContextMenu(window, "00000000-", 0);
      await setModelComponentsPointsSize(
        window,
        "modelPointsComponentOptions",
        componentPointsSize,
      );
      await setModelComponentsPointsColor(window, "modelPointsComponentOptions");
      await moveMouseOutOfTheWay(window);
    },
  );

  test("picked block points vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await closeObjectsTree(window);
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    await viewerContextMenu(window, box.width / 2, box.height / 2);
    await setModelComponentsPointsVertexAttribute(
      window,
      "modelPointsComponentOptions",
      blockVertexAttributeName,
      { colorMap: "roma" },
    );
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
