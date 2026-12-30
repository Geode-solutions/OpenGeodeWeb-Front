// Node imports

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  brepGeodeObjectType,
  defaultDataName,
  vertexAttributeType,
} from "#browser_helpers/constants";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  collapseModelComponentTypes,
  expandMeshComponentType,
  getModelComponentsObjectTree,
  hideAllComponentLeafRows,
  openModelComponentContextMenu,
  openModelComponentsTree,
  setModelTreeRowColorRandom,
  toggleModelTreeRow,
} from "#browser_helpers/object_trees/model_components_object_tree";
import {
  copyModelPointsColor,
  pasteModelPointsColorInput,
  setModelPointsColorInput,
  setModelPointsVertexAttribute,
  setModelPointsVertexAttributeNoDataColor,
} from "#browser_helpers/data/index";
import { applyAttribute } from "#browser_helpers/data/helpers/attribute";
import { expandMainObjectTree } from "#browser_helpers/object_trees/main_object_tree";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const vertexAttributeName = "test_vertex";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load brep and open model components", async ({ window }) => {
    // On the default background: the default black corners would not show on the contrasted one
    await loadTestDatas(window, [brepFilename]);
    await expandMainObjectTree(window);
    await openModelComponentsTree(window, brepGeodeObjectType, defaultDataName);
    await hideObjectInTree(window, "Blocks", undefined, getModelComponentsObjectTree(window));
    await hideAllComponentLeafRows(window, "Surfaces");
    await collapseModelComponentTypes(window);
    await moveMouseOutOfTheWay(window);
  });

  test("corners visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await toggleModelTreeRow(window, "Corners");
  });

  test("corners color", { tag: LIGHT_TAG }, async ({ window }) => {
    await toggleModelTreeRow(window, "Corners");
    await setModelTreeRowColorRandom(window, "Corners");
  });

  test("corners copy color to clipboard", async ({ window }) => {
    await copyModelPointsColor(window);
  });

  test("corners set color via input", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelPointsColorInput(window, "0, 255, 0");
  });

  test("corners paste color in input", { tag: LIGHT_TAG }, async ({ window }) => {
    await pasteModelPointsColorInput(window);
  });

  test("corners vertex attribute all corners", { tag: LIGHT_TAG }, async ({ window }) => {
    await expandMeshComponentType(window, "Corners");
    await openModelComponentContextMenu(window, "00000000-", 0);
    // Corners are points themselves: only the style options
    await expect(window.getByTestId("modelEdgesMenu")).toHaveCount(0);
    await expect(window.getByTestId("modelPointsMenu")).toHaveCount(0);
    await setModelPointsVertexAttribute(window, vertexAttributeName, { item: 0, colorMap: "vikO" });
    await moveMouseOutOfTheWay(window);
  });

  test(
    "corners vertex attribute unmapped elements color",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setModelPointsVertexAttributeNoDataColor(window);
    },
  );

  test(
    "corners vertex attribute all corners change item",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setModelPointsVertexAttribute(window, vertexAttributeName, { item: 1 });
      await moveMouseOutOfTheWay(window);
    },
  );

  test("corners vertex attribute one corner", { tag: LIGHT_TAG }, async ({ window }) => {
    await openModelComponentContextMenu(window, "00000000-", 0);
    const componentOptions = window.getByTestId("modelComponentOptions");
    await applyAttribute(window, componentOptions, {
      attributeType: vertexAttributeType,
      attributeName: vertexAttributeName,
      colorMap: "roma",
    });
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
