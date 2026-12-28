import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  buttonIn,
  inPage,
  mountInPage,
  pointAt,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";
import { flushPromises } from "@vue/test-utils";
import { setupActivePinia } from "@ogw_tests/utils";

const CARD_MS = 2000;
const FEATURE = "dataStyle.width";

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("setting row", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("shows the card of its feature from the icon as from the control", async () => {
    const featuresStore = relaunchedFeaturesStore([{ id: FEATURE }]);
    const wrapper = mountInPage({
      components: { SettingRow },
      template: `<SettingRow feature="${FEATURE}" icon="ph-ruler" data-testid="button"><input /></SettingRow>`,
    });
    await flushPromises();

    expect(buttonIn(wrapper).find("input").exists()).toBe(true);
    expect(featuresStore.buttonOf(FEATURE)).toBe(buttonIn(wrapper).element);

    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    expect(inPage("featureCard")?.textContent).toContain("Edge width");

    wrapper.unmount();
  });
});
