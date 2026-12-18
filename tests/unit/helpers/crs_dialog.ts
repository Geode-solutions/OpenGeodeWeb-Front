// Third party imports
import { type Mock, type MockInstance, expect, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { click } from "@ogw_tests/unit/helpers/dom";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { vuetify } from "@ogw_tests/utils";

const EXPECTED_EVENT_COUNT = 1;

const UTM_RESPONSE = {
  crs_name: "EPSG:32631",
  crs_info: { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" },
};

// A well: its trajectory in a local 3D CRS and in Lambert-93, its native 1D CRS
const WELL_LIST_RESPONSE = {
  crs_list: [
    { name: "position_3D", dimension: 3, active: true },
    { name: "EPSG:2154", dimension: 3, active: false, crs_info: LAMBERT },
    { name: "points", dimension: 1, active: true },
  ],
  default_crs: { name: "position_3D", dimension: 3 },
};

const RESPONSES: Record<string, unknown> = {
  "opengeodeweb_back/crs/active": { crs_name: "points" },
  "opengeodeweb_back/crs/assign_geographic": {
    crs: { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" },
  },
};

type BackStore = ReturnType<typeof useBackStore>;
type CrsMock = Mock<(...args: unknown[]) => Promise<void>>;

function scopeValue(): string | undefined {
  return document.body.querySelector<HTMLInputElement>('[data-testid="crsScope"] input:checked')
    ?.value;
}

function mockDataItems(items: DataItem[]): void {
  setDataItems(items);
  vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
}

// Answers each back request with the response of its schema
function answerRequests(responses: Record<string, unknown>): MockInstance<BackStore["request"]> {
  return vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
    const response = responses[schema.$id];
    callbacks?.response_function?.(response);
    await Promise.resolve();
    return response;
  });
}

// The active crs is UTM (so Convert is offered); assign answers with the given response
function stubRequests(
  crsMocks: { followProject: CrsMock; changeProjectCrs: CrsMock },
  assignResponse: unknown,
): MockInstance<BackStore["request"]> {
  const request = answerRequests({
    ...RESPONSES,
    "opengeodeweb_back/crs/active": UTM_RESPONSE,
    "opengeodeweb_back/crs/assign_geographic": assignResponse,
  });
  crsMocks.followProject.mockReset().mockResolvedValue(undefined);
  crsMocks.changeProjectCrs.mockReset().mockResolvedValue(undefined);
  return request;
}

// Assigns LAMBERT, answered with the given plausibility, and returns the warnings shown
async function assignAnswered(
  itemId: string,
  implausible: boolean,
): Promise<ReturnType<typeof useFeedbackStore>["feedbacks"]> {
  vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
  answerRequests({
    ...RESPONSES,
    "opengeodeweb_back/crs/assign_geographic": { crs: LAMBERT, implausible },
  });

  const wrapper = mount(CrsDialog, {
    global: { plugins: [vuetify] },
    props: { show: true, itemId },
    attachTo: document.body,
  });
  await flushPromises();
  click('[data-testid="crsSelectorStub"]');
  await flushPromises();
  click('[data-testid="crsAssignButton"]');
  await flushPromises();

  // The CRS is assigned anyway: the success feedback still follows
  expect(wrapper.emitted("assigned")?.length).toBe(EXPECTED_EVENT_COUNT);

  wrapper.unmount();
  return useFeedbackStore().feedbacks.filter((feedback) => feedback.type === "warning");
}

export {
  RESPONSES,
  UTM_RESPONSE,
  WELL_LIST_RESPONSE,
  answerRequests,
  assignAnswered,
  mockDataItems,
  scopeValue,
  stubRequests,
};
