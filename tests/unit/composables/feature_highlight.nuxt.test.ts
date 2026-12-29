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

  test("is the one of its menu, even when the feature is named after another group", () => {
    const moved = { id: NEW_FEATURE.id, menus: ["create"] };
    const featuresStore = relaunchedFeaturesStore([moved, VIEWED_FEATURE]);
    const ownGroup = addButton();
    const menu = addButton();
    featuresStore.addButton(GROUP, ownGroup);
    featuresStore.addButton("create", menu);

    expect(featuresStore.openerOf(moved.id)).toBe(menu);
    expect(featuresStore.closestTarget(moved.id)).toBe("create");
    expect(featuresStore.hasDot("create")).toBe(true);
    expect(featuresStore.hasDot(GROUP)).toBe(false);
    expect(featuresStore.openerOf(VIEWED_FEATURE.id)).toBe(ownGroup);
  });

  test("is for the user to choose when each viewer has its own", () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);
    const opener = addButton();
    const button = addButton();
    featuresStore.addButton(GROUP, opener);

    expect(featuresStore.hasSeveralButtons(NEW_FEATURE.id)).toBe(false);

    featuresStore.addButton(GROUP, addButton());

    expect(featuresStore.hasSeveralButtons(NEW_FEATURE.id)).toBe(true);

    featuresStore.addButton(NEW_FEATURE.id, button);

    expect(featuresStore.hasSeveralButtons(NEW_FEATURE.id)).toBe(false);

    featuresStore.addButton(NEW_FEATURE.id, addButton());

    expect(featuresStore.hasSeveralButtons(NEW_FEATURE.id)).toBe(true);

    featuresStore.removeButton(button);

    expect(featuresStore.hasSeveralButtons(NEW_FEATURE.id)).toBe(false);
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
