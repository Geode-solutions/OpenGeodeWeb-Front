// Third party imports
import type { Component } from "vue";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia, viewerProvide, vuetify } from "@ogw_tests/utils";
import ImageOptions from "@ogw_front/components/Viewer/Image/ImageOptions.vue";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const ROUTES_OPACITY = 0.4;
const IMAGE_ID = "image";
const IMAGE_OPACITY = 0.6;

// The circular item only shows its options once opened: the stub always shows them
const MENU_ITEM_STUB = { template: "<div><slot name='options' /></div>" };

function resolvedMock(): () => Promise<void> {
  return vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
}

// Mounts the given basemap options for the given basemap id
async function mountBasemapOptions(component: Component, id: string): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  const basemapStore = useBasemapStore();
  basemapStore.setOpacity = mockAs<typeof basemapStore.setOpacity>(resolvedMock());
  basemapStore.setCrop = mockAs<typeof basemapStore.setCrop>(resolvedMock());
  basemapStore.opacities = { satellite: 1, plan: 1, geology: 1, routes: ROUTES_OPACITY };
  const wrapper = await mountSuspended(component, {
    props: { dataId: id, index: 0 },
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { ViewerContextMenuItem: MENU_ITEM_STUB },
    },
  });
  return wrapper;
}

async function mountImageOptions(visibility: boolean): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  const dataStyleStore = useDataStyleStore("viewer_1");
  dataStyleStore.imageRemoteVisibility = mockAs<typeof dataStyleStore.imageRemoteVisibility>(
    () => visibility,
  );
  dataStyleStore.imageRemoteOpacity = mockAs<typeof dataStyleStore.imageRemoteOpacity>(
    () => IMAGE_OPACITY,
  );
  dataStyleStore.setImageRemoteVisibility =
    mockAs<typeof dataStyleStore.setImageRemoteVisibility>(resolvedMock());
  dataStyleStore.setImageRemoteOpacity =
    mockAs<typeof dataStyleStore.setImageRemoteOpacity>(resolvedMock());
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(resolvedMock());
  const wrapper = await mountSuspended(ImageOptions, {
    props: { dataId: IMAGE_ID, index: 0 },
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { ViewerContextMenuItem: MENU_ITEM_STUB },
    },
  });
  return wrapper;
}

export { IMAGE_ID, IMAGE_OPACITY, mountBasemapOptions, mountImageOptions };
