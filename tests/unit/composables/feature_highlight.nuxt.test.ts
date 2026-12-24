import {
  NEW_FEATURE,
  VIEWED_FEATURE,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";

const GIVE_UP_MS = 61_000;
const GROUP = "viewerTools";

vi.setConfig({ testTimeout: 10_000 });

function addButton(): HTMLElement {
  const button = document.createElement("button");
  document.body.append(button);
  return button;
}

describe("the button the user is guided to", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("stands out until it is clicked, whatever is clicked before", () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);
    const opener = addButton();
    const button = addButton();
    featuresStore.addButton(GROUP, opener);
    featuresStore.addButton(NEW_FEATURE.id, button);

    featuresStore.guideTo(NEW_FEATURE.id);
    opener.click();

    expect(featuresStore.highlighted).toBe(NEW_FEATURE.id);

    button.click();

    expect(featuresStore.highlighted).toBeUndefined();
  });

  test("is the one of the group for a feature alone in it", () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const opener = addButton();
    featuresStore.addButton(GROUP, opener);

    featuresStore.guideTo(NEW_FEATURE.id);
    opener.click();

    expect(featuresStore.highlighted).toBeUndefined();
  });

  test("stops standing out when the user does not follow", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);

    featuresStore.guideTo(NEW_FEATURE.id);
    await wait(GIVE_UP_MS);

    expect(featuresStore.highlighted).toBeUndefined();
  });

  test("leaves the highlight of a search alone", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);

    featuresStore.guideTo(NEW_FEATURE.id);
    featuresStore.highlighted = VIEWED_FEATURE.id;
    await wait(GIVE_UP_MS);

    expect(featuresStore.highlighted).toBe(VIEWED_FEATURE.id);
  });
});
