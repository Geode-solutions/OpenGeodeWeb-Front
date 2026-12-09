// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import ImageOptions from "@ogw_front/components/Viewer/Image/ImageOptions.vue";
import { MENU_ITEM_STUB } from "@ogw_tests/unit/helpers/context_menu_item";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const IMAGE_ID = "image";

const OPACITY = 0.6;

async function mountOptions(visibility: boolean): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  const dataStyleStore = useDataStyleStore();
  dataStyleStore.imageVisibility = mockAs<typeof dataStyleStore.imageVisibility>(() => visibility);
  dataStyleStore.imageOpacity = mockAs<typeof dataStyleStore.imageOpacity>(() => OPACITY);
  dataStyleStore.setImageVisibility = mockAs<typeof dataStyleStore.setImageVisibility>(
    vi.fn().mockResolvedValue(undefined),
  );
  dataStyleStore.setImageOpacity = mockAs<typeof dataStyleStore.setImageOpacity>(
    vi.fn().mockResolvedValue(undefined),
  );
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn().mockResolvedValue(undefined),
  );
  const wrapper = await mountSuspended(ImageOptions, {
    props: { dataId: IMAGE_ID, index: 0 },
    global: { plugins: [vuetify, pinia], stubs: { ViewerContextMenuItem: MENU_ITEM_STUB } },
  });
  return wrapper;
}

export { IMAGE_ID, OPACITY, mountOptions };
