// Node imports

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  checkFilterCategory,
  copyTreeRowId,
  expandGeodeObjectTypeInTree,
  fillSearchQuery,
  getTreeRowId,
  hideObjectInTree,
  openFilterMenu,
  toggleSearchObjects,
  toggleSortObjects,
  uncheckFilterCategory,
} from "#browser_helpers/object_trees/common";
import {
  collapseMainObjectTree,
  getMainObjectTree,
  toggleObjectsTree,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  collapseModelComponentsObjectTree,
  expandModelComponentsObjectTree,
  getModelComponentsObjectTree,
  openModelComponentsTree,
  setModelTreeRowColorRandom,
} from "#browser_helpers/object_trees/model_components_object_tree";
import { expectSortedBy, getTreeRows } from "#browser_helpers/object_trees/tree_rows";
import { assertDefined } from "#browser_helpers/other";
import { brepGeodeObjectType } from "#browser_helpers/constants";
import { closeAllMenus } from "#browser_helpers/app_interaction";
import { moveMouseOutOfTheWay } from "#browser_helpers/viewer_interaction";
import { resetCamera } from "#browser_helpers/camera_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const edc3dFilename = "test.og_edc3d";
const psf3dFilename = "test.og_psf3d";
const hso3dFilename = "test.og_hso3d";
// Start of the ids of the model components, shown as their names
const componentRowName = "00000000-";
// The BRep and the HybridSolid3D left by the filter, with their groups
const FILTERED_ROWS = 4;
// The rows of the components with "ff" in their name, with their groups
const SEARCHED_COMPONENT_ROWS = 7;
// Long enough to match a single object: the ids are random
const SEARCHED_ID_LENGTH = 8;

let surfaceId: string | undefined = undefined;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load all files", async ({ window }) => {
    test.slow();
    await loadTestDatas(window, [brepFilename]);
    await loadTestDatas(window, [edc3dFilename]);
    await loadTestDatas(window, [psf3dFilename]);
    await loadTestDatas(window, [hso3dFilename]);
  });

  test("reset camera", async ({ window }) => {
    await resetCamera(window);
  });

  test("filter objects", async ({ window }) => {
    await openFilterMenu(window, getMainObjectTree(window));
    await uncheckFilterCategory(window, "EdgedCurve3D");
    await uncheckFilterCategory(window, "PolygonalSurface3D");
    const mainObjectTree = getMainObjectTree(window);
    await expect(getTreeRows(mainObjectTree, "EdgedCurve3D")).toHaveCount(0);
    await expect(getTreeRows(mainObjectTree, "PolygonalSurface3D")).toHaveCount(0);
    await expect(getTreeRows(mainObjectTree)).toHaveCount(FILTERED_ROWS);
  });

  test("sort by id", async ({ window }) => {
    await closeAllMenus(window);
    await toggleSortObjects(window);
    await expectSortedBy(getMainObjectTree(window), "id");
  });

  test("sort by name", async ({ window }) => {
    await toggleSortObjects(window);
    await expectSortedBy(getMainObjectTree(window), "name");
  });

  test("hide HybridSolid3D objects", async ({ window }) => {
    await hideObjectInTree(window, "HybridSolid3D", undefined, getMainObjectTree(window));
  });

  test("search by text", async ({ window }) => {
    const mainObjectTree = getMainObjectTree(window);
    await toggleSearchObjects(window);
    await fillSearchQuery(window, "no such object", mainObjectTree);
    await expect(getTreeRows(mainObjectTree)).toHaveCount(0);
    await fillSearchQuery(window, "test", mainObjectTree);
    await expect(getTreeRows(mainObjectTree)).toHaveCount(FILTERED_ROWS);

    await fillSearchQuery(window, "", mainObjectTree);
    await expect(getTreeRows(mainObjectTree)).toHaveCount(FILTERED_ROWS);
  });

  test("search by id", async ({ window, screenshotMask }) => {
    const mainObjectTree = getMainObjectTree(window);
    // Clearing the search folded the groups back as they were before it
    await expandGeodeObjectTypeInTree(window, brepGeodeObjectType, mainObjectTree);
    const brepLabel = mainObjectTree
      .locator('[data-testid^="treeRow-"]', { hasText: "test" })
      .first();
    const brepId = await getTreeRowId(brepLabel, "test");
    const searchPrefix = brepId.slice(0, SEARCHED_ID_LENGTH);
    await fillSearchQuery(window, searchPrefix, mainObjectTree);
    await expect(getTreeRows(mainObjectTree, brepGeodeObjectType)).toHaveCount(1);
    await expect(getTreeRows(mainObjectTree, "HybridSolid3D")).toHaveCount(0);
    screenshotMask.locators = [window.getByTestId("searchObjectsInput")];
  });

  test("refilter object", async ({ window }) => {
    const mainObjectTree = getMainObjectTree(window);
    await fillSearchQuery(window, "", mainObjectTree);
    await openFilterMenu(window, mainObjectTree);
    await checkFilterCategory(window, "PolygonalSurface3D");
    await expect(getTreeRows(mainObjectTree, "PolygonalSurface3D")).toHaveCount(1);
    await expect(getTreeRows(mainObjectTree, "EdgedCurve3D")).toHaveCount(0);
  });

  test("collapse main object tree", async ({ window }) => {
    await closeAllMenus(window);
    await openModelComponentsTree(window, brepGeodeObjectType, "test");
    await collapseMainObjectTree(window);
  });

  test("toggle objects", async ({ window }) => {
    await toggleObjectsTree(window);
  });

  test("expand model components", async ({ window }) => {
    await expandModelComponentsObjectTree(window);
    await expect(
      getTreeRows(getModelComponentsObjectTree(window), componentRowName).first(),
    ).toBeVisible();
  });

  test("hide model blocks", async ({ window }) => {
    await hideObjectInTree(window, "Blocks", undefined, getModelComponentsObjectTree(window));
  });

  test("filter model components", async ({ window }) => {
    const modelComponentsObjectTree = getModelComponentsObjectTree(window);
    await modelComponentsObjectTree.getByTestId("filterObjectsButton").click();
    await waitForActionSettled(window);
    await window.getByTestId("filterCheckbox-Blocks").getByRole("checkbox").uncheck();
    await waitForActionSettled(window);
    await window.getByTestId("filterCheckbox-Lines").getByRole("checkbox").uncheck();
    await expect(getTreeRows(modelComponentsObjectTree, "Blocks")).toHaveCount(0);
    await expect(getTreeRows(modelComponentsObjectTree, "Lines")).toHaveCount(0);
    await expect(getTreeRows(modelComponentsObjectTree, "Corners")).toHaveCount(1);
  });

  test("sort model components by id", async ({ window }) => {
    await closeAllMenus(window);
    const modelComponentsObjectTree = getModelComponentsObjectTree(window);
    await modelComponentsObjectTree.getByTestId("sortObjectsButton").click();
    await waitForActionSettled(window);
    await moveMouseOutOfTheWay(window);
    await expectSortedBy(modelComponentsObjectTree, "id");
  });

  test("sort model components by name", async ({ window }) => {
    const modelComponentsObjectTree = getModelComponentsObjectTree(window);
    await modelComponentsObjectTree.getByTestId("sortObjectsButton").click();
    await expectSortedBy(modelComponentsObjectTree, "name");
  });

  test("search model components by text", async ({ window }) => {
    const modelComponentsObjectTree = getModelComponentsObjectTree(window);
    await modelComponentsObjectTree.getByTestId("searchObjectsButton").click();
    await waitForActionSettled(window);
    const searchInput = modelComponentsObjectTree
      .getByTestId("searchObjectsInput")
      .locator("input");
    await searchInput.fill("ff");
    await expect(getTreeRows(modelComponentsObjectTree)).toHaveCount(SEARCHED_COMPONENT_ROWS);
  });

  test("hide filtered corners", async ({ window }) => {
    await hideObjectInTree(window, "Corners", undefined, getModelComponentsObjectTree(window));
  });

  test("color filtered surfaces", async ({ window }) => {
    await setModelTreeRowColorRandom(window, "Surfaces");
  });

  test("clear model components searchbar", async ({ window }) => {
    await window.keyboard.press("Escape");
    await fillSearchQuery(window, "", getModelComponentsObjectTree(window));
  });

  test("copy surface id", async ({ window }) => {
    surfaceId = await copyTreeRowId(
      window,
      "Surfaces",
      "00000000-",
      getModelComponentsObjectTree(window),
    );
    expect(surfaceId).toBeTruthy();
    const copiedText = await window.evaluate(async () => {
      const clipboardText = await navigator.clipboard.readText();
      return clipboardText;
    });
    expect(copiedText).toBe(surfaceId);
  });

  test("search by copied surface id", async ({ window, screenshotMask }) => {
    const id = assertDefined(surfaceId, "surfaceId was not set by the previous test.");
    await fillSearchQuery(window, id, getModelComponentsObjectTree(window));
    screenshotMask.locators = [
      window.getByTestId("modelComponentsObjectTree").getByTestId("searchObjectsInput"),
    ];
  });

  test("collapse all model components", async ({ window }) => {
    await fillSearchQuery(window, "", getModelComponentsObjectTree(window));
    await collapseModelComponentsObjectTree(window);
    await expect(getTreeRows(getModelComponentsObjectTree(window), componentRowName)).toHaveCount(
      0,
    );
  });
}

export { registerTests };
