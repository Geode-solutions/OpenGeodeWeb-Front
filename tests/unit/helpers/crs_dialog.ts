// Third party imports
import { type Mock, type MockInstance, expect, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { vuetify } from "@ogw_tests/utils";

const EXPECTED_EVENT_COUNT = 1;
const CREATED_AT = "2026-01-01T00:00:00.000Z";

const UTM_RESPONSE = {
  crs_name: "EPSG:32631",
  crs_info: { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" },
};

const RESPONSES: Record<string, unknown> = {
  "opengeodeweb_back/crs/active": { crs_name: "points" },
  "opengeodeweb_back/crs/assign_geographic": {
    crs: { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" },
  },
};

type BackStore = ReturnType<typeof useBackStore>;

// The useCrs mocks reset by stubRequests
interface CrsMocks {
  followProject: Mock<(...args: unknown[]) => Promise<void>>;
  changeProjectCrs: Mock<(...args: unknown[]) => Promise<void>>;
}

const mockItem: DataItem = {
  data_id: "item-1",
  geode_id: "00000000-0000-0000-0000-000000000001",
  name: "Points",
  geode_object_type: "PointSet3D",
  viewer_object_type: "mesh",
  visible: true,
  created_at: CREATED_AT,
};

function scopeValue(): string | undefined {
  return document.body.querySelector<HTMLInputElement>('[data-testid="crsScope"] input:checked')
    ?.value;
}

function mockDataItems(items: DataItem[]): void {
  setDataItems(items);
  vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
}

// The active crs is UTM (so Convert is offered); assign answers with the given response
function stubRequests(
  assignResponse: unknown,
  crsMocks: CrsMocks,
): MockInstance<BackStore["request"]> {
  const responses: Record<string, unknown> = {
    ...RESPONSES,
    "opengeodeweb_back/crs/active": UTM_RESPONSE,
    "opengeodeweb_back/crs/assign_geographic": assignResponse,
  };
  const request = vi
    .spyOn(useBackStore(), "request")
    .mockImplementation(async ({ schema }, callbacks) => {
      const response = responses[schema.$id];
      callbacks?.response_function?.(response);
      await Promise.resolve();
      return response;
    });
  crsMocks.followProject.mockReset().mockResolvedValue(undefined);
  crsMocks.changeProjectCrs.mockReset().mockResolvedValue(undefined);
  return request;
}

// Assigns the crs, answered with the given plausibility, and returns the warnings shown
async function assignAnswered(
  crs: CRS,
  implausible: boolean,
): Promise<ReturnType<typeof useFeedbackStore>["feedbacks"]> {
  vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
  const responses: Record<string, unknown> = {
    ...RESPONSES,
    "opengeodeweb_back/crs/assign_geographic": { crs, implausible },
  };
  vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
    const response = responses[schema.$id];
    callbacks?.response_function?.(response);
    await Promise.resolve();
    return response;
  });

  const wrapper = mount(CrsDialog, {
    global: { plugins: [vuetify] },
    props: { show: true, itemId: mockItem.data_id },
    attachTo: document.body,
  });
  await flushPromises();
  document.body
    .querySelector('[data-testid="crsSelectorStub"]')
    ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flushPromises();
  document.body
    .querySelector('[data-testid="crsAssignButton"]')
    ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flushPromises();

  // The CRS is assigned anyway: the success feedback still follows
  expect(wrapper.emitted("assigned")?.length).toBe(EXPECTED_EVENT_COUNT);

  wrapper.unmount();
  return useFeedbackStore().feedbacks.filter((feedback) => feedback.type === "warning");
}

export {
  type CrsMocks,
  CREATED_AT,
  EXPECTED_EVENT_COUNT,
  RESPONSES,
  UTM_RESPONSE,
  assignAnswered,
  mockDataItems,
  mockItem,
  scopeValue,
  stubRequests,
};
