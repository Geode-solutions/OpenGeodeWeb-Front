// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { moveMouseOutOfTheWay } from "./app_interaction";

const TOOLTIP_TIMEOUT_MS = 2000;
const TOOLTIP_HOVER_ATTEMPTS = 3;

// The tooltip of this row, through the aria-describedby of its label. A tooltip of another row still closing
// (close delay and fade) holds the same test ids: an unscoped locator clicks into it
async function getTreeRowTooltip(window: Page, row: Locator): Promise<Locator> {
  const tooltipId = await row.getByTestId("treeItemLabel").first().getAttribute("aria-describedby");
  return window.locator(`[id="${tooltipId}"].v-overlay--active`);
}

// The tooltip opens on mouseenter: a hover landing while the tree re-renders misses it, so it is retried from
// Outside the row
async function hoverTreeRowTooltip(window: Page, row: Locator, target: Locator): Promise<void> {
  // Each attempt waits for the previous hover: they must run one after another
  // oxlint-disable no-await-in-loop
  for (let attempt = 1; attempt <= TOOLTIP_HOVER_ATTEMPTS; attempt += 1) {
    await moveMouseOutOfTheWay(window);
    await row.getByTestId("treeItemLabel").first().hover();
    const shown = await target
      .waitFor({ state: "visible", timeout: TOOLTIP_TIMEOUT_MS })
      .then(() => true)
      .catch(() => false);
    if (shown) {
      return;
    }
  }
  // oxlint-enable no-await-in-loop
  throw new Error(`The tree tooltip did not open after ${TOOLTIP_HOVER_ATTEMPTS} hovers`);
}

export { getTreeRowTooltip, hoverTreeRowTooltip };
