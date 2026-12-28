import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { useWayToCard } from "@ogw_front/composables/way_to_card";

const CHECK_MS = 260;
const CARD = { width: 340, height: 300 };
const START = { x: 600, y: 100 };
const STEP = { x: 80, y: 40 };

vi.setConfig({ testTimeout: 10_000 });

function movePointer(clientX: number, clientY: number): void {
  globalThis.dispatchEvent(new PointerEvent("pointermove", { clientX, clientY }));
  vi.advanceTimersByTime(CHECK_MS);
}

function leaveButton(): { way: ReturnType<typeof useWayToCard>; onGiveUp: () => void } {
  const card = document.createElement("div");
  vi.spyOn(card, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, CARD.width, CARD.height),
  );
  const onGiveUp = vi.fn<() => void>();
  const way = useWayToCard(() => card, { onGiveUp });
  way.leave(START);
  return { way, onGiveUp };
}

describe("way to the card of a feature", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("lasts as long as the mouse comes closer to the card", () => {
    const { way, onGiveUp } = leaveButton();

    movePointer(START.x - STEP.x, START.y + STEP.y);
    movePointer(START.x - 2 * STEP.x, START.y + 2 * STEP.y);

    expect(way.isOnTheWay.value).toBe(true);
    expect(onGiveUp).not.toHaveBeenCalled();
  });

  test.each([
    ["stops", START.x, START.y],
    ["goes to the button below", START.x, START.y + STEP.y],
    ["goes away", START.x + STEP.x, START.y],
  ])("ends when the mouse %s", (_, clientX, clientY) => {
    const { way, onGiveUp } = leaveButton();

    movePointer(clientX, clientY);

    expect(way.isOnTheWay.value).toBe(false);
    expect(onGiveUp).toHaveBeenCalledExactlyOnceWith();
  });

  test("only listens to the mouse on the way", () => {
    const listen = vi.spyOn(globalThis, "addEventListener");
    const forget = vi.spyOn(globalThis, "removeEventListener");
    const card = document.createElement("div");
    const way = useWayToCard(() => card, { onGiveUp: vi.fn<() => void>() });

    expect(listen).not.toHaveBeenCalled();

    way.leave(START);

    expect(listen).toHaveBeenCalledExactlyOnceWith("pointermove", expect.any(Function));

    way.arrive();

    expect(forget).toHaveBeenCalledExactlyOnceWith("pointermove", expect.any(Function));
  });

  test("ends in the card, which stays open", () => {
    const { way, onGiveUp } = leaveButton();

    way.arrive();
    movePointer(START.x, START.y);

    expect(way.isOnTheWay.value).toBe(false);
    expect(onGiveUp).not.toHaveBeenCalled();
  });
});
