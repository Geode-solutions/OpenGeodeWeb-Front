import { type Locator, type Page, expect } from "@playwright/test";
import {
  clickCollapseOrExpandAll,
  collapseGeodeObjectTypeInTree,
  collapseTreeGroup,
  expandGeodeObjectTypeInTree,
  getTreeRowByTextAndParent,
} from "./common";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { ensureMenuOpen, resetMenuScroll } from "#browser_helpers/viewer_interaction";
import { expandGeodeObjectType, getMainObjectTree } from "./main_object_tree";
import { setModelColor } from "#browser_helpers/data/model/color";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

function getModelComponentsObjectTree(window: Page): Locator {
  return window.getByTestId("modelComponentsObjectTree");
}

function getModelComponentTypeTab(window: Page): Locator {
  return window.getByTestId("modelTab_type");
}

async function collapseModelComponentsObjectTree(window: Page): Promise<void> {
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  await clickCollapseOrExpandAll(window, modelComponentsObjectTree, "ph-arrows-in-line-vertical");
}
async function expandModelComponentsObjectTree(window: Page): Promise<void> {
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  await clickCollapseOrExpandAll(window, modelComponentsObjectTree, "ph-arrows-out-line-vertical");
}

async function collapseModelComponentsObjectTreeGroup(
  window: Page,
  groupName: string,
): Promise<void> {
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  await collapseTreeGroup(window, modelComponentsObjectTree, groupName);
}

const MODEL_COMPONENT_TYPES = ["Corners", "Lines", "Surfaces", "Blocks"];

async function collapseModelComponentTypes(window: Page): Promise<void> {
  for (const componentType of MODEL_COMPONENT_TYPES) {
    // oxlint-disable-next-line no-await-in-loop
    await collapseModelComponentsObjectTreeGroup(window, componentType);
  }
}

async function expandMeshComponentType(window: Page, componentType: string): Promise<void> {
  await expandGeodeObjectTypeInTree(window, componentType, getModelComponentsObjectTree(window));
}

async function collapseMeshComponentType(window: Page, componentType: string): Promise<void> {
  await collapseGeodeObjectTypeInTree(window, componentType, getModelComponentsObjectTree(window));
}

async function hoverModelComponentRow(
  window: Page,
  modelComponentType: string,
  modelComponentName: string | undefined,
): Promise<void> {
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  const modelComponentRow = await getTreeRowByTextAndParent(
    window,
    modelComponentType,
    modelComponentName,
    modelComponentsObjectTree,
  );
  await modelComponentRow.hover();
  await waitForActionSettled(window);
}

async function hoverCorners(window: Page, modelComponentName?: string): Promise<void> {
  await hoverModelComponentRow(window, "Corners", modelComponentName);
}

async function hoverLines(window: Page, modelComponentName?: string): Promise<void> {
  await hoverModelComponentRow(window, "Lines", modelComponentName);
}

async function hoverSurfaces(window: Page, modelComponentName?: string): Promise<void> {
  await hoverModelComponentRow(window, "Surfaces", modelComponentName);
}

async function hoverModelBlock(window: Page, modelComponentName?: string): Promise<void> {
  await hoverModelComponentRow(window, "Blocks", modelComponentName);
}

async function toggleModelTreeRow(
  window: Page,
  rowName: string,
  rowIndex = 0,
  treeIndex = 0,
): Promise<void> {
  await closeAllMenus(window);
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  const row = modelComponentsObjectTree
    .nth(treeIndex)
    .getByTestId("treeRowWrapper")
    .filter({ hasText: rowName })
    .nth(rowIndex);
  const btn = row
    .getByTestId("visibleObjectEyeButton")
    .or(row.getByTestId("hiddenObjectEyeButton"))
    .first();
  const wasVisible = await row.getByTestId("visibleObjectEyeButton").first().isVisible();
  await btn.click();
  await waitForActionSettled(window);
  const toggledTestId = wasVisible ? "hiddenObjectEyeButton" : "visibleObjectEyeButton";
  await expect(row.getByTestId(toggledTestId).first()).toBeVisible();
}

async function openModelComponentContextMenu(
  window: Page,
  rowName: string,
  rowIndex = 0,
  treeIndex = 0,
): Promise<void> {
  await closeAllMenus(window);
  const modelComponentsObjectTree = getModelComponentsObjectTree(window);
  const row = modelComponentsObjectTree
    .nth(treeIndex)
    .getByTestId("treeRowWrapper")
    .filter({ hasText: rowName })
    .nth(rowIndex);
  const label = row.locator(".tree-item-label").first();
  await label.click({ button: "right", force: true });
  await waitForActionSettled(window);
  await ensureMenuOpen(window, "modelStyleMenu");
  await resetMenuScroll(window, 0);
}

// Opens the style menu of the first component of a type (e.g. "Surfaces")
async function openModelComponentTypeContextMenu(
  window: Page,
  componentType: string,
): Promise<void> {
  await closeAllMenus(window);
  const row = await getTreeRowByTextAndParent(
    window,
    componentType,
    "00000000-",
    getModelComponentsObjectTree(window),
  );
  await row.locator(".tree-item-label").first().click({ button: "right", force: true });
  await waitForActionSettled(window);
  await ensureMenuOpen(window, "modelStyleMenu");
  await resetMenuScroll(window, 0);
}

async function setModelTreeRowColorRandom(
  window: Page,
  rowName: string,
  rowIndex = 0,
): Promise<void> {
  await openModelComponentContextMenu(window, rowName, rowIndex);
  await setModelColor(window);
}

async function openModelComponentsTree(
  window: Page,
  geodeObjectType: string,
  dataName: string,
): Promise<void> {
  await expandGeodeObjectType(window, geodeObjectType);
  const mainObjectTree = getMainObjectTree(window);
  const row = await getTreeRowByTextAndParent(window, geodeObjectType, dataName, mainObjectTree);
  await row.getByTestId("expandModelComponentsButton").first().click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// The model components tree button toggles its view: only click it when the view is shown
async function closeModelComponentsTree(
  window: Page,
  geodeObjectType: string,
  dataName: string,
): Promise<void> {
  const isVisible = await getModelComponentsObjectTree(window)
    .isVisible()
    .catch(() => false);
  if (isVisible) {
    await openModelComponentsTree(window, geodeObjectType, dataName);
  }
}

async function hideAllComponentLeafRows(window: Page, categoryName: string): Promise<void> {
  const tree = getModelComponentsObjectTree(window);
  await expandGeodeObjectTypeInTree(window, categoryName, tree);
  const leafRows = tree.getByTestId("treeRowWrapper").filter({ hasText: "00000000-" });
  const count = await leafRows.count();
  for (let i = 0; i < count; i += 1) {
    const row = leafRows.nth(i);
    const eyeBtn = row.getByTestId("visibleObjectEyeButton").first();
    // oxlint-disable no-await-in-loop
    if (await eyeBtn.isVisible()) {
      await eyeBtn.click({ force: true });
      // The shim clicks through a positional selector (nth among the tree's eye buttons): wait for this row to flip before the next click, or the index shifts under it
      await row.getByTestId("hiddenObjectEyeButton").first().waitFor({ state: "attached" });
    }
  }
  await waitForActionSettled(window);
}

export {
  closeModelComponentsTree,
  collapseMeshComponentType,
  collapseModelComponentsObjectTree,
  collapseModelComponentsObjectTreeGroup,
  collapseModelComponentTypes,
  expandMeshComponentType,
  expandModelComponentsObjectTree,
  getModelComponentTypeTab,
  getModelComponentsObjectTree,
  hideAllComponentLeafRows,
  hoverCorners,
  hoverLines,
  hoverModelBlock,
  hoverSurfaces,
  openModelComponentContextMenu,
  openModelComponentTypeContextMenu,
  openModelComponentsTree,
  setModelTreeRowColorRandom,
  toggleModelTreeRow,
};
