import type { Ref } from "vue";
import { useIntervalFn } from "@vueuse/core";

// How often the mouse has to be closer to the card than before
const CHECK_MS = 250;
const MIN_PROGRESS_PX = 5;

interface Position {
  x: number;
  y: number;
}

function distanceTo(card: HTMLElement, { x, y }: Position): number {
  const { left, right, top, bottom } = card.getBoundingClientRect();
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
}

interface WayToCard {
  // Whether the mouse is between the button and its card
  isOnTheWay: Readonly<Ref<boolean>>;
  // The mouse leaves the button
  leave: (from: Position) => void;
  // The mouse is in the card, or back on the button
  arrive: () => void;
}

// Follows the mouse from a button to its card, over the other buttons: it gives up once the mouse stops coming closer
function useWayToCard(
  card: () => HTMLElement | undefined,
  { onGiveUp }: { onGiveUp: () => void },
): WayToCard {
  const isOnTheWay = ref(false);
  let position: Position = { x: 0, y: 0 };
  let lastDistance = 0;

  function currentDistance(): number {
    const element = card();
    if (element === undefined) {
      return lastDistance;
    }
    return distanceTo(element, position);
  }

  function checkProgress(): void {
    const distance = currentDistance();
    if (distance > lastDistance - MIN_PROGRESS_PX) {
      isOnTheWay.value = false;
      onGiveUp();
    }
    lastDistance = distance;
  }
  const checks = useIntervalFn(checkProgress, CHECK_MS, { immediate: false });

  function followMouse({ clientX, clientY }: PointerEvent): void {
    position = { x: clientX, y: clientY };
  }
  // Only on the way: a page has hundreds of these buttons
  watch(
    isOnTheWay,
    (isGoing) => {
      if (isGoing) {
        globalThis.addEventListener("pointermove", followMouse);
        checks.resume();
      } else {
        globalThis.removeEventListener("pointermove", followMouse);
        checks.pause();
      }
    },
    { flush: "sync" },
  );

  function arrive(): void {
    isOnTheWay.value = false;
  }

  function leave(from: Position): void {
    position = from;
    lastDistance = currentDistance();
    isOnTheWay.value = true;
  }

  return { isOnTheWay, leave, arrive };
}

export { useWayToCard };
