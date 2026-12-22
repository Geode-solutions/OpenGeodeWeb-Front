import {
  CURRENT_VERSION,
  NEW_FEATURE,
  OLD_FEATURE,
  updatedFeaturesStore,
} from "@ogw_tests/unit/helpers/features";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick, ref } from "vue";
import type { Feature } from "@ogw_front/types/features";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeatureDots } from "@ogw_front/composables/feature_dots";

vi.setConfig({ testTimeout: 10_000 });

const PANEL_FEATURE: Feature = { id: "create" };
const TOOL: Feature = { id: "tool", parent: "create", since: "1.1.0" };

// The app launched again on the same machine: the settings are written at the next tick
async function relaunch(features: Feature[]): Promise<ReturnType<typeof useFeatureDots>> {
  await nextTick();
  const dots = useFeatureDots(ref(features));
  dots.setAppVersion(CURRENT_VERSION);
  return dots;
}

describe("feature dots", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
  });

  test("nothing is new on a first launch", async () => {
    const dots = await relaunch([NEW_FEATURE]);

    expect(dots.isNew(NEW_FEATURE)).toBe(false);

    const relaunched = await relaunch([NEW_FEATURE]);

    expect(relaunched.isNew(NEW_FEATURE)).toBe(false);
  });

  test("the features added since the last opened version are new", async () => {
    updatedFeaturesStore([]);
    const dots = await relaunch([NEW_FEATURE, OLD_FEATURE]);

    expect(dots.hasDot(NEW_FEATURE.id)).toBe(true);
    expect(dots.hasDot(OLD_FEATURE.id)).toBe(false);
  });

  test("a version that cannot be compared has nothing new", async () => {
    const dots = await relaunch([NEW_FEATURE]);
    dots.setAppVersion("latest");
    dots.setAppVersion("next");

    expect(dots.isNew(NEW_FEATURE)).toBe(false);
  });

  test("a viewed feature loses its dot, and does not get it back at the next launch", async () => {
    updatedFeaturesStore([]);
    const dots = await relaunch([NEW_FEATURE]);

    dots.markViewed(NEW_FEATURE.id);

    expect(dots.hasDot(NEW_FEATURE.id)).toBe(false);
    expect(dots.isNew(NEW_FEATURE)).toBe(true);

    const relaunched = await relaunch([NEW_FEATURE]);

    expect(relaunched.hasDot(NEW_FEATURE.id)).toBe(false);
  });

  test("the dots can stay until the next launch", async () => {
    updatedFeaturesStore([]);
    const dots = await relaunch([NEW_FEATURE]);
    dots.dotMode.value = "nextLaunch";

    dots.markViewed(NEW_FEATURE.id);

    expect(dots.hasDot(NEW_FEATURE.id)).toBe(true);

    const relaunched = await relaunch([NEW_FEATURE]);

    expect(relaunched.hasDot(NEW_FEATURE.id)).toBe(false);
  });

  test("the dots can be turned off", async () => {
    updatedFeaturesStore([]);
    const dots = await relaunch([NEW_FEATURE]);

    dots.dotMode.value = "off";

    expect(dots.hasDot(NEW_FEATURE.id)).toBe(false);
  });

  test("a new tool also marks the button that opens its panel", async () => {
    updatedFeaturesStore([]);
    const dots = await relaunch([PANEL_FEATURE, TOOL]);

    expect(dots.hasDot(PANEL_FEATURE.id)).toBe(true);

    dots.markViewed(TOOL.id);

    expect(dots.hasDot(PANEL_FEATURE.id)).toBe(false);
  });
});
