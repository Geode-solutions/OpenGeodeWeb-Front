// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsSelector from "@ogw_front/components/CrsSelector.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { useBackStore } from "@ogw_front/stores/back";

vi.setConfig({ testTimeout: 10_000 });

const NZTM = {
  authority: "EPSG",
  code: "2193",
  name: "NZGD2000 / New Zealand Transverse Mercator 2000",
};

// oxlint-disable-next-line eslint/init-declarations
let pinia: ReturnType<typeof setupActivePinia>;

const ALL_CRS = [NZTM, LAMBERT];

// The selector of a data without crs, the back answering with the given fitting crs.
// Undefined: the data cannot be checked
async function mountFitting(fitting: unknown[] | undefined, props = {}): Promise<VueWrapper> {
  const backStore = useBackStore();
  // Awaited by the store like the real request
  function request({ schema }: { schema: { $id: string } }): unknown {
    if (schema.$id.endsWith("fitting_list")) {
      return { crs_list: fitting };
    }
    return { crs_list: ALL_CRS };
  }
  backStore.request = mockAs<typeof backStore.request>(vi.fn(request));
  const wrapper = await mountSuspended(CrsSelector, {
    global: { plugins: [vuetify, pinia] },
    props: {
      geodeObjectType: "BRep",
      favorites: [],
      recent: [],
      fittedDataIds: ["data-1"],
      ...props,
    },
  });
  await flushPromises();
  return wrapper;
}

describe("crs fitting the data", () => {
  beforeEach(() => {
    pinia = setupActivePinia();
  });

  test("lists only the fitting crs, also as chips, until all are asked", async () => {
    const wrapper = await mountFitting([NZTM], { favorites: [NZTM, LAMBERT] });

    expect(wrapper.find("tbody").text()).toContain(NZTM.name);
    expect(wrapper.find("tbody").text()).not.toContain(LAMBERT.name);
    expect(wrapper.findAll('[data-testid="crsFavoriteChip"]')).toHaveLength(1);

    await wrapper.find('[data-testid="crsShowAll"] input').setValue(true);

    expect(wrapper.find("tbody").text()).toContain(LAMBERT.name);
    expect(wrapper.findAll('[data-testid="crsFavoriteChip"]')).toHaveLength(2);
  });

  test("offers to georeference the data when no crs fits", async () => {
    const wrapper = await mountFitting([]);

    expect(wrapper.find('[data-testid="crsNoneFits"]').text()).toContain("local frame");
    expect(wrapper.find("tbody").exists()).toBe(false);

    await wrapper.find('[data-testid="crsNoneFitsGeoreference"]').trigger("click");

    expect(wrapper.emitted()).toHaveProperty("georeference");
  });

  test("lists every crs when the data cannot be checked", async () => {
    const wrapper = await mountFitting(undefined);

    expect(wrapper.find('[data-testid="crsShowAll"]').exists()).toBe(false);
    expect(wrapper.find("tbody").text()).toContain(LAMBERT.name);
  });
});
