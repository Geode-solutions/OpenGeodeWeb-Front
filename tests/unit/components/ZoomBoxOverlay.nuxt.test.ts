// Third party imports
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { Position } from "@vueuse/core";
import { nextTick } from "vue";

// Local imports
import {
  HEIGHT,
  PRIMARY_BUTTON,
  START,
  WIDTH,
  drag,
  getOverlay,
  mountOverlay,
  pointer,
} from "@ogw_tests/unit/helpers/zoom_box_overlay";

const SECONDARY_BUTTON = 2;
const TIMEOUT = 5000;
const RECTANGLE = ".zoom-box-rectangle";
const SQUARE_DRAG: Position = { x: 60, y: 60 };
const TINY_DRAG: Position = { x: 12, y: 12 };

describe("zoom box overlay", () => {
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
      value: (): void => undefined,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  test(
    "zooms on the viewport-shaped dragged box",
    async () => {
      const zoomToBox = await mountOverlay();
      await drag(SQUARE_DRAG);

      expect(zoomToBox).toHaveBeenCalledExactlyOnceWith(
        { start: { x: 10, y: 10 }, end: { x: 110, y: 60 } },
        { width: WIDTH, height: HEIGHT },
      );
    },
    TIMEOUT,
  );

  test(
    "shows the rectangle only while dragging",
    async () => {
      await mountOverlay();
      const overlay = getOverlay();
      overlay.dispatchEvent(pointer("pointerdown", START));
      overlay.dispatchEvent(pointer("pointermove", SQUARE_DRAG));
      await nextTick();

      expect(document.querySelector(RECTANGLE)).toHaveProperty("style.width", "100px");

      overlay.dispatchEvent(pointer("pointerup", SQUARE_DRAG, 0));
      await nextTick();

      expect(document.querySelector(RECTANGLE)).toBeNull();
    },
    TIMEOUT,
  );

  test.each([
    ["a simple click", START, PRIMARY_BUTTON],
    ["a drag below the threshold", TINY_DRAG, PRIMARY_BUTTON],
    ["the secondary button", SQUARE_DRAG, SECONDARY_BUTTON],
  ])(
    "does not zoom on %s",
    async (_case, target, buttons) => {
      const zoomToBox = await mountOverlay();
      await drag(target, buttons);

      expect(zoomToBox).not.toHaveBeenCalled();
    },
    TIMEOUT,
  );
});
