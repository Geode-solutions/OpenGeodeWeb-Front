// Third party imports
import { beforeEach, describe, expect, test } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import BasemapAttribution from "@ogw_front/components/BasemapAttribution.vue";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { vuetify } from "@ogw_tests/utils";

const ATTRIBUTION = 'data-testid="basemapAttribution"';
const TIMEOUT = 5000;
const VIEWER = "viewer_1";
const OTHER_VIEWER = "viewer_2";
const LABEL_PROPS = { props: { viewerId: VIEWER } };

describe("basemap attribution", () => {
  beforeEach(async () => {
    await useBasemapStore().setMaps(["satellite"]);
    useBasemapStore().attribution = "© Test tiles";
    useBasemapDetailStore(VIEWER).attribution = undefined;
    useBasemapDetailStore(OTHER_VIEWER).attribution = undefined;
  });

  test(
    "shows the attribution when defined",
    async () => {
      const wrapper = await mountSuspended(BasemapAttribution, LABEL_PROPS);

      expect(wrapper.html()).toContain(ATTRIBUTION);
      expect(wrapper.text()).toBe("© Test tiles");
    },
    TIMEOUT,
  );

  test(
    "shows nothing without attribution",
    async () => {
      useBasemapStore().attribution = undefined;
      const wrapper = await mountSuspended(BasemapAttribution, LABEL_PROPS);

      expect(wrapper.html()).not.toContain(ATTRIBUTION);
    },
    TIMEOUT,
  );

  test(
    "adds the sources of the detail once, and removes them with it",
    async () => {
      const wrapper = await mountSuspended(BasemapAttribution, LABEL_PROPS);
      useBasemapDetailStore(VIEWER).attribution = "© Test tiles | © Detail tiles";
      await nextTick();

      expect(wrapper.text()).toBe("© Test tiles | © Detail tiles");

      useBasemapDetailStore(VIEWER).attribution = undefined;
      await nextTick();

      expect(wrapper.text()).toBe("© Test tiles");
    },
    TIMEOUT,
  );

  test(
    "shows nothing once every map is hidden, even with a detail left",
    async () => {
      useBasemapDetailStore(VIEWER).attribution = "© Detail tiles";
      const wrapper = await mountSuspended(BasemapAttribution, LABEL_PROPS);
      await useBasemapStore().setMaps([]);
      await nextTick();

      expect(wrapper.html()).not.toContain(ATTRIBUTION);
    },
    TIMEOUT,
  );

  test(
    "ignores the detail of another viewer",
    async () => {
      useBasemapDetailStore(OTHER_VIEWER).attribution = "© Detail tiles";
      const wrapper = await mountSuspended(BasemapAttribution, LABEL_PROPS);

      expect(wrapper.text()).toBe("© Test tiles");
    },
    TIMEOUT,
  );
});

describe("topography attribution", () => {
  test(
    "credits the topography while it is shown, after the maps, with its height reference",
    async () => {
      const pinia = await setupTopography(createTopographyMocks());
      const wrapper = await mountSuspended(BasemapAttribution, {
        ...LABEL_PROPS,
        global: { plugins: [vuetify, pinia] },
      });

      expect(wrapper.html()).not.toContain(ATTRIBUTION);

      const topographyStore = await showTopography();
      useBasemapStore().attribution = "© Test tiles";
      await nextTick();

      expect(wrapper.text()).toBe("© Test tiles | IGN - RGE ALTI, Licence Ouverte 2.0");
      expect(wrapper.getComponent(InfoTooltip).props("text")).toContain("NGF-IGN69");

      await topographyStore.setShown(false);

      expect(wrapper.text()).toBe("© Test tiles");
    },
    TIMEOUT,
  );
});
