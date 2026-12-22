import { type Page, expect } from "@playwright/test";
import { waitForActionSettled } from "./wait_for_action_settled";

async function moveMouseOutOfTheWay(window: Page): Promise<void> {
  await window.mouse.move(0, 0);
}
async function closeAllMenus(window: Page): Promise<void> {
  await window.keyboard.press("Escape");
  await waitForActionSettled(window);
}

const CLOSE_SNACKBAR_TIMEOUT_MS = 2000;

// Errors stay open and the other snackbars auto-dismiss after 10s (see feedback store): too slow between tests.
// Not every action produces a snackbar (e.g. a successful visibility toggle doesn't), so only close it if present.
// Some actions stack several (e.g. an assign with an implausible CRS warning): all of them are closed.
async function closeFeedbackSnackbar(window: Page): Promise<void> {
  const snackbars = window.getByTestId("feedbackSnackbar");
  // Each close removes a snackbar: they must be closed one after another
  // oxlint-disable no-await-in-loop
  while ((await snackbars.count()) > 0) {
    const count = await snackbars.count();
    // The snackbar may auto-dismiss between the count and the click: its button is then gone for good
    // The newest one is always on screen, the oldest ones may be above its top
    await snackbars
      .last()
      .getByTestId("feedbackCloseBtn")
      .click({ force: true, timeout: CLOSE_SNACKBAR_TIMEOUT_MS })
      .catch(() => undefined);
    // Several may leave at once (closed and auto-dismissed): only require that one is gone.
    // A forced click on a snackbar still sliding in can miss it (e.g. a second failed build right after the
    // First): the loop then clicks again, bounded by the timeout of the test
    await expect(snackbars)
      .not.toHaveCount(count, { timeout: CLOSE_SNACKBAR_TIMEOUT_MS })
      .catch(() => undefined);
  }
  // oxlint-enable no-await-in-loop
}

export { closeAllMenus, closeFeedbackSnackbar, moveMouseOutOfTheWay };
