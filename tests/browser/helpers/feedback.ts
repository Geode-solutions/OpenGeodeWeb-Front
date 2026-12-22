// Third party imports
import type { Page } from "@playwright/test";

// Local imports
import { closeFeedbackSnackbar } from "./app_interaction";

// Browser-side state kept across page.evaluate calls by expectFeedback
declare global {
  var e2eFeedbackSeen: boolean | undefined;
  var e2eFeedbackObserver: MutationObserver | undefined;
}

// A success or warning snackbar leaves after 10s: a slow basemap build (external tile servers) can outlast it
// While the action settles, so it is watched from before the action
const FEEDBACK_TIMEOUT_MS = 60_000;

// Starts latching the first feedback snackbar holding the text: the observer stops once it has shown
async function watchFeedback(window: Page, text: string): Promise<void> {
  await window.evaluate((expected: string) => {
    globalThis.e2eFeedbackObserver?.disconnect();
    globalThis.e2eFeedbackSeen = false;
    function latch(): void {
      const snackbars = document.querySelectorAll('[data-testid="feedbackSnackbar"]');
      if ([...snackbars].some((snackbar) => snackbar.textContent.includes(expected))) {
        globalThis.e2eFeedbackSeen = true;
        globalThis.e2eFeedbackObserver?.disconnect();
      }
    }
    const observer = new MutationObserver(latch);
    observer.observe(document.body, { characterData: true, childList: true, subtree: true });
    globalThis.e2eFeedbackObserver = observer;
    latch();
  }, text);
}

async function expectFeedback(
  window: Page,
  text: string,
  action: () => Promise<void>,
): Promise<void> {
  // The action may close the snackbar right after it shows, between two polls of a locator wait:
  // A page-side observer latches it as soon as it is rendered.
  // Several builds can fail with the same message (e.g. one per aligned data): any of them will do
  await watchFeedback(window, text);
  await action();
  await window.waitForFunction(() => globalThis.e2eFeedbackSeen === true, undefined, {
    timeout: FEEDBACK_TIMEOUT_MS,
  });
  await closeFeedbackSnackbar(window);
}

export { FEEDBACK_TIMEOUT_MS, expectFeedback };
