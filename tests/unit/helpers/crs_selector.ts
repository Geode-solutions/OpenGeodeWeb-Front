// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, type setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsSelector from "@ogw_front/components/CrsSelector.vue";
import { useCrsStore } from "@ogw_front/stores/crs";

// The crs selector of a BRep, listing the given crs, with the given shortlist props
async function mountCrsShortlist(
  pinia: ReturnType<typeof setupActivePinia>,
  props: Record<string, unknown>,
  crsList: unknown[],
): Promise<VueWrapper> {
  const crsStore = useCrsStore();
  crsStore.geographicList = mockAs<typeof crsStore.geographicList>(
    vi.fn<() => Promise<unknown[]>>().mockResolvedValue(crsList),
  );
  const wrapper = await mountSuspended(CrsSelector, {
    global: { plugins: [vuetify, pinia] },
    props: { geodeObjectType: "BRep", favorites: [], recent: [], ...props },
  });
  await wrapper.vm.$nextTick();
  return wrapper;
}

export { mountCrsShortlist };
