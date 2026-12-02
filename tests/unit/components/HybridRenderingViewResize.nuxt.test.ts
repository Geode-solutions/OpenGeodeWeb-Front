// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { mockAs, viewerProvide, vuetify } from "@ogw_tests/utils";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

vi.setConfig({ testTimeout: 10_000 });

const OBSERVERS: { notify: (width: number, height: number) => void }[] = [];
const FULL_WIDTH = 1160;
const HALF_WIDTH = 577;
const HEIGHT = 500;

const { resizes } = vi.hoisted(() => ({
  resizes: [] as { viewerId: string; width: number; height: number }[],
}));

vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, () => ({
  useHybridViewerStore: (viewerId: string): Record<string, unknown> => ({
    initHybridViewer: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    setContainer: vi.fn<() => void>(),
    resize: vi.fn<(width: number, height: number) => Promise<void>>(async (width, height) => {
      resizes.push({ viewerId, width, height });
      await Promise.resolve();
    }),
  }),
}));

// The panel of a viewer is observed by its own ResizeObserver
function fakeResizeObserver(onResize: ResizeObserverCallback): Record<string, unknown> {
  OBSERVERS.push({
    notify: (width, height): void => {
      const entries = mockAs<ResizeObserverEntry[]>([{ contentRect: { width, height } }]);
      onResize(entries, mockAs<ResizeObserver>({}));
    },
  });
  return {
    observe: vi.fn<() => void>(),
    unobserve: vi.fn<() => void>(),
    disconnect: vi.fn<() => void>(),
  };
}

describe("hybrid rendering view resize", () => {
  beforeEach(() => {
    OBSERVERS.length = 0;
    resizes.length = 0;
    vi.stubGlobal("ResizeObserver", fakeResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("a viewer resizes its remote view with its own panel when another viewer is added", async () => {
    await mountSuspended(HybridRenderingView, {
      global: {
        plugins: [vuetify],
        provide: viewerProvide,
        stubs: {
          ClientOnly: false,
          ColormapQuickPicker: true,
          HybridViewerTooltip: true,
          OrientationOverlay: true,
          ViewToolbar: true,
          ZoomBoxOverlay: true,
        },
      },
    });
    await vi.waitFor(() => {
      expect(OBSERVERS.length).toBeGreaterThan(0);
    });
    // The panel is measured at the full width, then a second viewer halves it
    for (const observer of OBSERVERS) {
      observer.notify(FULL_WIDTH, HEIGHT);
    }
    await flushPromises();
    for (const observer of OBSERVERS) {
      observer.notify(HALF_WIDTH, HEIGHT);
    }
    await flushPromises();

    // Changes during a resize are applied once it is over
    await vi.waitFor(() => {
      expect(resizes.at(-1)).toStrictEqual({
        viewerId: "viewer_1",
        width: HALF_WIDTH,
        height: HEIGHT,
      });
    });
  });
});
