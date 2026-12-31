// Node imports

// Third party imports

// Local imports
import {
  brepGeodeObjectType,
  defaultDataName,
  polyhedronAttributeType,
  vertexAttributeType,
} from "#browser_helpers/constants";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  copyModelPolyhedraColor,
  pasteModelPolyhedraColorInput,
  setModelPolyhedraColorInput,
  setModelPolyhedraPolyhedronAttribute,
  setModelPolyhedraVertexAttribute,
  setModelPolyhedraVertexAttributeNoDataColor,
} from "#browser_helpers/data/index";
import {
  expandMeshComponentType,
  getModelComponentsObjectTree,
  hideAllComponentLeafRows,
  hoverLines,
  hoverSurfaces,
  openModelComponentContextMenu,
  openModelComponentsTree,
  setModelTreeRowColorRandom,
  toggleModelTreeRow,
} from "#browser_helpers/object_trees/model_components_object_tree";
import { applyAttribute } from "#browser_helpers/data/helpers/attribute";
import { expandMainObjectTree } from "#browser_helpers/object_trees/main_object_tree";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const vertexAttributeName = "test_vertex2";
const polyhedronAttributeName = "test_polyhedron";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load brep", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await setContrastedBackground(window);
    await expandMainObjectTree(window);
  });

  test("object tree model components", async ({ window }) => {
    await closeAllMenus(window);
    await openModelComponentsTree(window, brepGeodeObjectType, defaultDataName);
    await hideObjectInTree(window, "Blocks", undefined, getModelComponentsObjectTree(window));
    await hideAllComponentLeafRows(window, "Surfaces");
    await moveMouseOutOfTheWay(window);
  });

  test("object tree hover lines", async ({ window }) => {
    await hoverLines(window);
  });

  test("object tree hover first surface", async ({ window }) => {
    await hoverSurfaces(window, "00000000-");
  });

  test("blocks visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await toggleModelTreeRow(window, "Blocks");
  });

  test("blocks color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelTreeRowColorRandom(window, "Blocks");
  });

  test("blocks copy color to clipboard", async ({ window }) => {
    await copyModelPolyhedraColor(window);
  });

  test("blocks set color via input", { tag: LIGHT_TAG }, async ({ window }) => {
    await setModelPolyhedraColorInput(window, "0, 255, 0");
  });

  test("blocks paste color in input", { tag: LIGHT_TAG }, async ({ window }) => {
    await pasteModelPolyhedraColorInput(window);
  });

  test(
    "blocks vertex attribute all blocks one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await expandMeshComponentType(window, "Blocks");
      await openModelComponentContextMenu(window, "00000000-", 0);
      await setModelPolyhedraVertexAttribute(window, vertexAttributeName, {
        item: 0,
        colorMap: "vikO",
      });
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "blocks vertex attribute unmapped elements color one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setModelPolyhedraVertexAttributeNoDataColor(window);
    },
  );

  test(
    "blocks vertex attribute all blocks change item one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setModelPolyhedraVertexAttribute(window, vertexAttributeName, { item: 1 });
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "blocks vertex attribute one block one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await openModelComponentContextMenu(window, "00000000-", 0);
      const componentOptions = window.getByTestId("modelComponentOptions");
      await applyAttribute(window, componentOptions, {
        attributeType: vertexAttributeType,
        attributeName: vertexAttributeName,
        colorMap: "roma",
      });
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "blocks polyhedron attribute all blocks one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await openModelComponentContextMenu(window, "00000000-", 0);
      await setModelPolyhedraPolyhedronAttribute(window, polyhedronAttributeName);
      await moveMouseOutOfTheWay(window);
    },
  );

  test(
    "blocks polyhedron attribute one block one component",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await openModelComponentContextMenu(window, "00000000-", 0);
      const componentOptions = window.getByTestId("modelComponentOptions");
      await applyAttribute(window, componentOptions, {
        attributeType: polyhedronAttributeType,
        attributeName: polyhedronAttributeName,
        colorMap: "roma",
      });
      await moveMouseOutOfTheWay(window);
    },
  );
}

export { registerTests };
