// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { moveMouseOutOfTheWay } from "./app_interaction";

const TOOLTIP_HOVER_ATTEMPTS = 3;
const TOOLTIP_HOVER_TIMEOUT_MS = 30_000;

// The tooltip opens on mouseenter: a hover landing while the tree re-renders misses it, so it is retried from
// Outside the row. The tooltip can also close between its opening and the use of its content: both are retried together
async function hoverTreeRowTooltip(
  window: Page,
  row: Locator,
  useTooltip: () => Promise<void>,
): Promise<void> {
  // Each attempt waits for the previous hover: they must run one after another
  // oxlint-disable no-await-in-loop
  for (let attempt = 1; attempt <= TOOLTIP_HOVER_ATTEMPTS; attempt += 1) {
    await moveMouseOutOfTheWay(window);
    await row.getByTestId("treeItemLabel").first().hover({ timeout: TOOLTIP_HOVER_TIMEOUT_MS });
    const used = await useTooltip()
      .then(() => true)
      .catch(() => false);
    if (used) {
      return;
    }
  }
  // oxlint-enable no-await-in-loop
  throw new Error(
    `The tree tooltip did not open or stay open after ${TOOLTIP_HOVER_ATTEMPTS} hovers`,
  );
}

export { hoverTreeRowTooltip };
