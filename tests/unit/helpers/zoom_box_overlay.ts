// Third party imports
import { type MockInstance, vi } from "vitest";
import type { Position } from "@vueuse/core";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { nextTick } from "vue";

// Local imports
import { viewerProvide, vuetify } from "@ogw_tests/utils";
import ZoomBoxOverlay from "@ogw_front/components/ZoomBoxOverlay.vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const WIDTH = 200;
const HEIGHT = 100;
const PRIMARY_BUTTON = 1;
const OVERLAY = '[data-testid="zoomBoxOverlay"]';
const START: Position = { x: 10, y: 10 };

function pointer(type: string, point: Position, buttons = PRIMARY_BUTTON): PointerEvent {
  return new PointerEvent(type, { clientX: point.x, clientY: point.y, buttons, bubbles: true });
}

function getOverlay(): Element {
  const overlay = document.querySelector(OVERLAY);
  if (!overlay) {
    throw new Error("Zoom box overlay is not mounted");
  }
  return overlay;
}

async function mountOverlay(): Promise<MockInstance> {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, WIDTH, HEIGHT),
  );
  const zoomToBox = vi.spyOn(useHybridViewerStore("viewer_1"), "zoomToBox").mockResolvedValue();
  await mountSuspended(ZoomBoxOverlay, {
    attachTo: document.body,
    global: { provide: viewerProvide, plugins: [vuetify] },
  });
  return zoomToBox;
}

async function drag(target: Position, buttons = PRIMARY_BUTTON): Promise<void> {
  const overlay = getOverlay();
  overlay.dispatchEvent(pointer("pointerdown", START, buttons));
  overlay.dispatchEvent(pointer("pointermove", target, buttons));
  overlay.dispatchEvent(pointer("pointerup", target, 0));
  await nextTick();
}

export { HEIGHT, PRIMARY_BUTTON, START, WIDTH, drag, getOverlay, mountOverlay, pointer };
