// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { moveMouseOutOfTheWay } from "./app_interaction";

const TOOLTIP_TIMEOUT_MS = 2000;
const TOOLTIP_HOVER_ATTEMPTS = 3;

function getTreeRowLabel(row: Locator): Locator {
  return row.getByTestId("treeItemLabel").first();
}

// The tooltip of this row, through the aria-describedby of its label. A tooltip of another row still closing
// (close delay and fade) holds the same test ids: an unscoped locator clicks into it
async function getTreeRowTooltip(window: Page, label: Locator): Promise<Locator> {
  const tooltipId = await label.getAttribute("aria-describedby");
  if (tooltipId === null || tooltipId === "") {
    throw new Error("The tree row label has no aria-describedby: its tooltip cannot be found");
  }
  return window.locator(`[id="${tooltipId}"].v-overlay--active`);
}

// The tooltip opens on mouseenter: a hover landing while the tree re-renders misses it, so it is retried from
// Outside the row. The tooltip id is read after each hover: a re-render can remount the label with a new id
async function hoverTreeRowTooltip(window: Page, row: Locator, testId: string): Promise<Locator> {
  const label = getTreeRowLabel(row);
  // Each attempt waits for the previous hover: they must run one after another
  // oxlint-disable no-await-in-loop
  for (let attempt = 1; attempt <= TOOLTIP_HOVER_ATTEMPTS; attempt += 1) {
    await moveMouseOutOfTheWay(window);
    await label.hover();
    const tooltip = await getTreeRowTooltip(window, label);
    const target = tooltip.getByTestId(testId);
    const shown = await target
      .waitFor({ state: "visible", timeout: TOOLTIP_TIMEOUT_MS })
      .then(() => true)
      .catch(() => false);
    if (shown) {
      return target;
    }
  }
  // oxlint-enable no-await-in-loop
  throw new Error(`The tree tooltip did not open after ${TOOLTIP_HOVER_ATTEMPTS} hovers`);
}

export { hoverTreeRowTooltip };
