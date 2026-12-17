import { type ComputedRef, computed, ref } from "vue";
import type { Pixels } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerCore } from "./core";

// A viewer whose image never comes back is shown anyway after this delay
const PREPARING_TIMEOUT_MS = 5000;
// The server may render at another scale: an image of the new size has the same aspect ratio as the view
const RATIO_TOLERANCE = 0.02;

interface HybridViewerPreparing {
  // The viewer hides its view while it is prepared: its data, styles and tools are not all shown yet
  is_preparing: ComputedRef<boolean>;
  prepareWhile: <Result>(task: () => Promise<Result>) => Promise<Result>;
  prepareUntilResized: () => void;
  resizing: (width: Pixels, height: Pixels) => void;
  imageReceived: (width: Pixels, height: Pixels) => void;
}

function createHybridViewerPreparing(viewerId: ViewerId): HybridViewerPreparing {
  // Taken once: a task ending after the viewer is closed must not open its scope again
  const { remoteRender } = useHybridViewerCore(viewerId);
  const pendingTasks = ref(0);
  // The image shown is stretched to the old size of the viewer until the image of its new size comes
  const awaitingResize = ref(false);
  const awaitingImage = ref(false);
  // Set by a resize: an image rendered before it, at the old size, may still come
  let expectedRatio: number | undefined = undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined = undefined;

  const is_preparing = computed(
    () => pendingTasks.value > 0 || awaitingResize.value || awaitingImage.value,
  );

  function stopPreparing(): void {
    expectedRatio = undefined;
    awaitingResize.value = false;
    awaitingImage.value = false;
  }

  function startTimeout(): void {
    clearTimeout(timeout);
    timeout = setTimeout(stopPreparing, PREPARING_TIMEOUT_MS);
  }

  // The view shows again with the first image rendered once every task is done
  async function prepareWhile<Result>(task: () => Promise<Result>): Promise<Result> {
    pendingTasks.value += 1;
    startTimeout();
    try {
      const result = await task();
      return result;
    } finally {
      pendingTasks.value -= 1;
      if (pendingTasks.value === 0) {
        awaitingImage.value = true;
        startTimeout();
        await remoteRender();
      }
    }
  }

  function prepareUntilResized(): void {
    awaitingResize.value = true;
    startTimeout();
  }

  // Called before the render of the new size: the next image has the right size
  function resizing(width: Pixels, height: Pixels): void {
    if (awaitingResize.value) {
      expectedRatio = width / height;
      awaitingResize.value = false;
      awaitingImage.value = true;
      startTimeout();
    }
  }

  function imageReceived(width: Pixels, height: Pixels): void {
    if (pendingTasks.value > 0 || awaitingResize.value) {
      return;
    }
    if (
      expectedRatio !== undefined &&
      Math.abs(width / height - expectedRatio) > RATIO_TOLERANCE * expectedRatio
    ) {
      return;
    }
    expectedRatio = undefined;
    awaitingImage.value = false;
  }

  return {
    is_preparing,
    prepareWhile,
    prepareUntilResized,
    resizing,
    imageReceived,
  };
}

// One instance per viewer
function useHybridViewerPreparing(viewerId: ViewerId): HybridViewerPreparing {
  return runInViewerScope(viewerId, "hybridViewerPreparing", () =>
    createHybridViewerPreparing(viewerId),
  );
}

export { PREPARING_TIMEOUT_MS, useHybridViewerPreparing };
export type { HybridViewerPreparing };
