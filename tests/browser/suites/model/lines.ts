// Node imports

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  brepGeodeObjectType,
  defaultDataName,
  edgeAttributeType,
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
  copyModelEdgesColor,
  pasteModelEdgesColorInput,
  setModelEdgesColorInput,
  setModelEdgesEdgeAttribute,
  setModelEdgesVertexAttribute,
  setModelEdgesVertexAttributeNoDataColor,
} from "#browser_helpers/data/index";
import { applyAttribute } from "#browser_helpers/data/helpers/attribute";
import { expandMainObjectTree } from "#browser_helpers/object_trees/main_object_tree";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const vertexAttributeName = "test_vertex";
const edgeAttributeName = "test_edge";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load brep and open model components", async ({ window }) => {
    // On the default background: the default black lines would not show on the contrasted one
    await loadTestDatas(window, [brepFilename]);
    await expandMainObjectTree(window);
    await openModelComponentsTree(window, brepGeodeObjectType, defaultDataName);
    await hideObjectInTree(window, "Blocks", undefined, getModelComponentsObjectTree(window));
    await hideAllComponentLeafRows(window, "Surfaces");
    await collapseModelComponentTypes(window);
    await moveMouseOutOfTheWay(window);
  });

  test("lines visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await closeAllMenus(window);
    await collapseModelComponentTypes(window);
    await toggleModelTreeRow(window, "Lines");
  });

  test("lines color", { tag: LIGHT_TAG }, async ({ window }) => {
    await toggleModelTreeRow(window, "Lines");
    await setModelTreeRowColorRandom(window, "Lines");
  });

  test("lines copy color to clipboard", async ({ window }) => {
    await copyModelEdgesColor(window);
  });

  test("lines set color via input", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelEdgesColorInput(window, "0, 255, 0");
  });

  test("lines paste color in input", { tag: LIGHT_TAG }, async ({ window }) => {
    await pasteModelEdgesColorInput(window);
  });

  test("lines vertex attribute all lines", { tag: LIGHT_TAG }, async ({ window }) => {
    await expandMeshComponentType(window, "Lines");
    await openModelComponentContextMenu(window, "00000000-", 0);
    // Lines are edges themselves: no edges options
    await expect(window.getByTestId("modelEdgesMenu")).toHaveCount(0);
    await expect(window.getByTestId("modelPointsMenu")).toHaveCount(1);
    await setModelEdgesVertexAttribute(window, vertexAttributeName, { item: 0, colorMap: "vikO" });
    await moveMouseOutOfTheWay(window);
  });

  test("lines vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelEdgesVertexAttributeNoDataColor(window);
  });

  test("lines vertex attribute all lines change item", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelEdgesVertexAttribute(window, vertexAttributeName, { item: 1 });
    await moveMouseOutOfTheWay(window);
  });

  test("lines vertex attribute one line", { tag: LIGHT_TAG }, async ({ window }) => {
    await openModelComponentContextMenu(window, "00000000-", 0);
    const componentOptions = window.getByTestId("modelComponentOptions");
    await applyAttribute(window, componentOptions, {
      attributeType: vertexAttributeType,
      attributeName: vertexAttributeName,
      colorMap: "roma",
    });
    await moveMouseOutOfTheWay(window);
  });

  test("lines edge attribute all lines", { tag: LIGHT_TAG }, async ({ window }) => {
    await openModelComponentContextMenu(window, "00000000-", 0);
    await setModelEdgesEdgeAttribute(window, edgeAttributeName, { item: 0 });
    await moveMouseOutOfTheWay(window);
  });

  test("lines edge attribute one line", { tag: LIGHT_TAG }, async ({ window }) => {
    await openModelComponentContextMenu(window, "00000000-", 0);
    const componentOptions = window.getByTestId("modelComponentOptions");
    await applyAttribute(window, componentOptions, {
      attributeType: edgeAttributeType,
      attributeName: edgeAttributeName,
      item: 0,
      colorMap: "roma",
    });
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
