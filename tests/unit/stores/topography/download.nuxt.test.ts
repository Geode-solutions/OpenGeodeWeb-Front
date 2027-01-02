// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { registerEndpoint } from "@nuxt/test-utils/runtime";
import { setResponseStatus } from "h3";

// Local imports
import { DATA_BOUNDS, FRANCE } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import type { TopographyRequest } from "@ogw_front/stores/topography_helpers/types";
import { useActivityStore } from "@ogw_front/stores/activity";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useTopographyDownload } from "@ogw_front/stores/topography_helpers/download";

vi.setConfig({ testTimeout: 10_000 });

const NOT_FOUND = 404;
const MISSING = 0.387;
// The widest text a warning shows, in letters
const WARNING_LENGTH = 31;
const ASKED: TopographyRequest = { bounds: DATA_BOUNDS, crs: LAMBERT, max_side: 256 };
const REFUSED = { ...ASKED, max_side: mockAs<TopographyRequest["max_side"]>("many") };

function isSilent(): boolean {
  return true;
}

describe("failures of a download", () => {
  beforeEach(() => {
    setupActivePinia();
    mockAs<{ base_url: string }>(useBackStore()).base_url = "";
    registerEndpoint(back_schemas.opengeodeweb_back.basemap.topography.$id, {
      method: "POST",
      handler: (event) => {
        setResponseStatus(event, NOT_FOUND);
        return { code: NOT_FOUND, name: "Not Found", description: "No heights" };
      },
    });
  });

  test.each([
    ["refused by the back", ASKED],
    ["refused by the schema", REFUSED],
  ])("%s: told once, in a message and in the activity", async (_case, asked) => {
    await expect(useTopographyDownload().download(asked, [FRANCE])).rejects.toThrow(Error);

    const [feedback, ...others] = useFeedbackStore().feedbacks;

    expect(others).toStrictEqual([]);
    expect(feedback).toMatchObject({ type: "error", occurrences: 1 });
    expect(useActivityStore().unseen_errors).toBe(1);
  });

  test.each([
    ["refused by the back", ASKED],
    ["refused by the schema", REFUSED],
  ])("%s but silent: only listed in the activity", async (_case, asked) => {
    const download = useTopographyDownload().download(asked, [FRANCE], isSilent);

    await expect(download).rejects.toThrow(Error);
    expect(useFeedbackStore().feedbacks).toStrictEqual([]);
    expect(useActivityStore()).toMatchObject({ unseen_errors: 0, error_count: 1 });
  });

  test("the warnings fit in their line", () => {
    const { tellMissing, tellNoHeights } = useTopographyDownload();
    tellMissing(MISSING);
    tellNoHeights();
    const told = useFeedbackStore().feedbacks.map(({ description }) => String(description));

    expect(told).toStrictEqual(["39 % of the area has no height", "No ground heights in the area"]);
    expect(Math.max(...told.map((text) => text.length))).toBeLessThan(WARNING_LENGTH);
  });
});
