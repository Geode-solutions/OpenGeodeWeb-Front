import { beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick, ref } from "vue";
import type { Feature } from "@ogw_front/types/features";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeatureDots } from "@ogw_front/composables/feature_dots";

vi.setConfig({ testTimeout: 10_000 });

const RULER: Feature = { id: "viewerTools.ruler" };
const CURVE: Feature = { id: "create.curve" };
const POINT: Feature = { id: "create.point" };
const FEATURES = [RULER, CURVE, POINT];
const STORAGE_KEY = "ogw-features";

// The app launched on the same machine: the settings are written at the next tick
async function launch(features = FEATURES): Promise<ReturnType<typeof useFeatureDots>> {
  await nextTick();
  return useFeatureDots(ref(features));
}

async function stored(): Promise<string | null> {
  await nextTick();
  return localStorage.getItem(STORAGE_KEY);
}

describe("feature dots", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
  });

  test("everything is new on a first launch", async () => {
    const dots = await launch();

    expect(FEATURES.every(({ id }) => dots.isNew(id))).toBe(true);
    expect(FEATURES.every(({ id }) => dots.hasDot(id))).toBe(true);
  });

  test("a viewed feature is recorded by group and loses its dot for good", async () => {
    const dots = await launch();

    dots.markViewed(RULER.id);

    expect(dots.hasDot(RULER.id)).toBe(false);
    expect(dots.hasDot(CURVE.id)).toBe(true);
    // Its card still says that it is new, until the next launch
    expect(dots.isNew(RULER.id)).toBe(true);
    await expect(stored()).resolves.toBe(
      '{"dots":"viewed","viewed":{"viewerTools":{"ruler":true}}}',
    );
  });

  test("the features viewed before this launch are not new", async () => {
    const dots = await launch();
    dots.markViewed(RULER.id);

    const relaunched = await launch();

    expect(relaunched.isNew(RULER.id)).toBe(false);
    expect(relaunched.hasDot(CURVE.id)).toBe(true);
  });

  test("until the next launch: the dots stay, viewed or not, and are gone at the next launch", async () => {
    const dots = await launch();
    dots.setDotMode("nextLaunch");
    dots.markViewed(RULER.id);

    expect(dots.hasDot(RULER.id)).toBe(true);
    expect(dots.hasDot(CURVE.id)).toBe(true);

    const relaunched = await launch();

    expect(FEATURES.some(({ id }) => relaunched.hasDot(id))).toBe(false);
  });

  test("trying a mode does not take away the dots of the features not viewed yet", async () => {
    const dots = await launch();
    dots.setDotMode("nextLaunch");
    await nextTick();
    dots.setDotMode("viewed");

    expect(dots.hasDot(CURVE.id)).toBe(true);
  });

  test("turned off: no dot, and nothing is recorded", async () => {
    const dots = await launch();
    dots.setDotMode("off");

    dots.markViewed(RULER.id);

    expect(dots.hasDot(RULER.id)).toBe(false);
    expect(dots.isNew(RULER.id)).toBe(false);
    await expect(stored()).resolves.toBe('{"dots":"off","viewed":{}}');
  });

  test("the button that opens a group has a dot while one of its features has one", async () => {
    const dots = await launch();

    dots.markViewed(CURVE.id);

    expect(dots.hasDot("create")).toBe(true);

    dots.markViewed(POINT.id);

    expect(dots.hasDot("create")).toBe(false);
    expect(dots.hasDot("viewerTools")).toBe(true);
  });

  test("a button repeated on every row has no dot, and gives none to its group", async () => {
    const dots = await launch([{ id: "objectTree.focus", repeated: true }]);

    expect(dots.isNew("objectTree.focus")).toBe(true);
    expect(dots.hasDot("objectTree.focus")).toBe(false);
    expect(dots.hasDot("objectTree")).toBe(false);
  });

  test("a feature the app does not have is not recorded", async () => {
    const dots = await launch([RULER]);

    dots.markViewed(CURVE.id);

    await expect(stored()).resolves.not.toContain("curve");
  });
});
