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
  setModelComponentsEdgesColor,
  setModelComponentsEdgesVertexAttribute,
  setModelComponentsEdgesVisibility,
  setModelComponentsEdgesWidth,
} from "#browser_helpers/data/index";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const vertexAttributeName = "test_vertex";
const blockVertexAttributeName = "test_vertex2";
const allComponentsEdgesWidth = 3;
const componentEdgesWidth = 8;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load brep and open model components", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await expandMainObjectTree(window);
    await openModelComponentsTree(window, brepGeodeObjectType, defaultDataName);
    await moveMouseOutOfTheWay(window);
  });

  // Only the visibility changes: the screenshot shows the default edges style
  test(
    "all components edges default style from object tree",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await closeAllMenus(window);
      await openDataContextMenu(window, brepGeodeObjectType, defaultDataName);
      await setModelComponentsEdgesVisibility(window, "modelEdgesComponentsOptions", true);
      await moveMouseOutOfTheWay(window);
    },
  );

  test("all components edges from object tree", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await openDataContextMenu(window, brepGeodeObjectType, defaultDataName);
    await setModelComponentsEdgesVisibility(window, "modelEdgesComponentsOptions", true);
    await setModelComponentsEdgesWidth(
      window,
      "modelEdgesComponentsOptions",
      allComponentsEdgesWidth,
    );
    await setModelComponentsEdgesColor(window, "modelEdgesComponentsOptions");
    await moveMouseOutOfTheWay(window);
  });

  test(
    "surfaces edges vertex attribute from components tree",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await closeAllMenus(window);
      await getModelComponentsObjectTree(window)
        .locator(".tree-row-wrapper", { hasText: "Surfaces" })
        .locator(".tree-item-label")
        .first()
        .click({ button: "right" });
      await waitForActionSettled(window);
      await setModelComponentsEdgesVertexAttribute(
        window,
        "modelEdgesComponentTypeOptions",
        vertexAttributeName,
        { colorMap: "vikO" },
      );
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "one surface edges width and color from components tree",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await expandMeshComponentType(window, "Surfaces");
      await openModelComponentContextMenu(window, "00000000-", 0);
      await setModelComponentsEdgesWidth(window, "modelEdgesComponentOptions", componentEdgesWidth);
      await setModelComponentsEdgesColor(window, "modelEdgesComponentOptions");
      await moveMouseOutOfTheWay(window);
    },
  );

  test("picked block edges vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await closeObjectsTree(window);
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    await viewerContextMenu(window, box.width / 2, box.height / 2);
    await setModelComponentsEdgesVertexAttribute(
      window,
      "modelEdgesComponentOptions",
      blockVertexAttributeName,
      { colorMap: "roma" },
    );
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
