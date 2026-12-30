// The physical properties of a model, under the components in its tree: their rows, the value of a component and the
// Coloring and eye buttons of a property

// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { getModelComponentsObjectTree } from "./model_components_object_tree";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

function getPhysicalPropertyColoringButton(window: Page, name: string): Locator {
  return getModelComponentsObjectTree(window).getByTestId(`physicalPropertyColoring-${name}`);
}

// The row of a property, found by its coloring button (its title may be truncated). The button locator of `has` is
// Looked for inside each row: it starts from the page, not from the tree
function getPhysicalPropertyRow(window: Page, name: string): Locator {
  return getModelComponentsObjectTree(window)
    .getByTestId("treeRowWrapper")
    .filter({ has: window.getByTestId(`physicalPropertyColoring-${name}`) });
}

// Opens the given properties, by their name (e.g. "porosity")
async function expandPhysicalProperties(window: Page, names: string[]): Promise<void> {
  for (const name of names) {
    // oxlint-disable-next-line no-await-in-loop -- each row moves once the previous one is opened
    await getPhysicalPropertyRow(window, name).getByTestId("expandTreeRowButton").click();
    // oxlint-disable-next-line no-await-in-loop
    await waitForActionSettled(window);
  }
  await moveMouseOutOfTheWay(window);
}

// The title over the components or the physical properties of a model, folding them
function getModelTreeSection(window: Page, section: "components" | "physicalProperties"): Locator {
  return getModelComponentsObjectTree(window).getByTestId(`modelTreeSection-${section}`);
}

// The value of a property on a component, as its row shows it
function getPhysicalValue(window: Page, componentId: string): Locator {
  return getModelComponentsObjectTree(window).getByTestId(`physicalValue-${componentId}`);
}

// Colors the model by a property, by its name (e.g. "porosity"), or removes that coloring
async function togglePhysicalPropertyColoring(window: Page, name: string): Promise<void> {
  await closeAllMenus(window);
  await getPhysicalPropertyColoringButton(window, name).click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// Shows or hides the components carrying a property, from its eye
async function togglePhysicalPropertyVisibility(window: Page, name: string): Promise<void> {
  await closeAllMenus(window);
  const row = getPhysicalPropertyRow(window, name);
  await row
    .getByTestId("visibleObjectEyeButton")
    .or(row.getByTestId("hiddenObjectEyeButton"))
    .or(row.getByTestId("indeterminateObjectEyeButton"))
    .first()
    .click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

export {
  expandPhysicalProperties,
  getModelTreeSection,
  getPhysicalPropertyColoringButton,
  getPhysicalPropertyRow,
  getPhysicalValue,
  togglePhysicalPropertyColoring,
  togglePhysicalPropertyVisibility,
};
