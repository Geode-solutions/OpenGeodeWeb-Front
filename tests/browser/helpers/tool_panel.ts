// The panel of a viewer tool, and the datasets it applies to: a switch for all the visible ones, else a select

// Third party imports
import { type Locator, type Page, expect } from "@playwright/test";

// Local imports
import { waitForActionSettled } from "./wait_for_action_settled";

// These helpers set a state instead of toggling it, so that a retried test ends in the same state

interface ToolPanelState {
  buttonTestId: string;
  // Any element shown only while the panel is open
  contentTestId: string;
  open: boolean;
}

async function setToolPanelOpen(
  window: Page,
  { buttonTestId, contentTestId, open }: ToolPanelState,
): Promise<void> {
  const content = window.getByTestId(contentTestId);
  if ((await content.isVisible()) === open) {
    return;
  }
  await window.getByTestId(buttonTestId).click();
  await content.waitFor({ state: open ? "visible" : "hidden" });
  await waitForActionSettled(window);
}

async function setMenuOpen(
  window: Page,
  { select, option, open }: { select: Locator; option: Locator; open: boolean },
): Promise<void> {
  if ((await option.isVisible()) === open) {
    return;
  }
  // Forced clicks skip Playwright's scroll into view, which shifts the layout of the screenshots
  await select.click({ force: true });
  await option.waitFor({ state: open ? "visible" : "hidden" });
  await waitForActionSettled(window);
}

interface DatasetSelection {
  selectTestId: string;
  optionTestId: string;
  datasetName: string;
  selected: boolean;
}

async function setDatasetSelected(
  window: Page,
  { selectTestId, optionTestId, datasetName, selected }: DatasetSelection,
): Promise<void> {
  const select = window.getByTestId(selectTestId);
  const option = window.getByTestId(optionTestId).filter({ hasText: datasetName }).first();
  // The select shows one chip per selected dataset
  const chip = select.locator(".v-chip").filter({ hasText: datasetName });
  if ((await chip.count()) > 0 !== selected) {
    await setMenuOpen(window, { select, option, open: true });
    await option.click({ force: true });
    await waitForActionSettled(window);
  }
  await setMenuOpen(window, { select, option, open: false });
  await expect(chip).toHaveCount(selected ? 1 : 0);
}

async function setSwitchChecked(
  window: Page,
  switchTestId: string,
  checked: boolean,
): Promise<void> {
  await window.getByTestId(switchTestId).getByRole("checkbox").setChecked(checked, { force: true });
  await waitForActionSettled(window);
}

export { setDatasetSelected, setSwitchChecked, setToolPanelOpen };
