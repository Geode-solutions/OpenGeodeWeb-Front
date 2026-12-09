// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, type setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsSelector from "@ogw_front/components/CrsSelector.vue";
import { useCrsStore } from "@ogw_front/stores/crs";

const NZTM = {
  authority: "EPSG",
  code: "2193",
  name: "NZGD2000 / New Zealand Transverse Mercator 2000",
};
const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const NZGD_3D = { authority: "EPSG", code: "4959", name: "NZGD2000" };

async function mountShortlist(
  pinia: ReturnType<typeof setupActivePinia>,
  props: Record<string, unknown>,
  crsList = [NZTM, LAMBERT],
): Promise<VueWrapper> {
  const crsStore = useCrsStore();
  crsStore.geographicList = mockAs<typeof crsStore.geographicList>(
    vi.fn().mockResolvedValue(crsList),
  );
  const wrapper = await mountSuspended(CrsSelector, {
    global: { plugins: [vuetify, pinia] },
    props: { geodeObjectType: "BRep", favorites: [], recent: [], ...props },
  });
  await wrapper.vm.$nextTick();
  return wrapper;
}

export { LAMBERT, NZGD_3D, NZTM, mountShortlist };
