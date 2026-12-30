import { useEventListener, useTimeoutFn } from "@vueuse/core";
import type { FeatureId } from "@ogw_front/types/features";
import type { Ref } from "vue";

// The time to reach the button, even behind two menus
const GUIDE_MS = 60_000;

interface FeatureHighlight {
  // The feature whose button stands out, or the button that leads to it
  highlighted: Ref<FeatureId | undefined>;
  // Until the user clicks its button, or gives up
  guideTo: (id: FeatureId) => void;
}

function useFeatureHighlight(
  isButtonOf: (id: FeatureId, element: Element) => boolean,
): FeatureHighlight {
  const highlighted = ref<FeatureId>();
  const guided = ref<FeatureId>();

  // Another feature may stand out since then, from the results of a search
  function stop(): void {
    if (highlighted.value === guided.value) {
      highlighted.value = undefined;
    }
    guided.value = undefined;
  }
  const timer = useTimeoutFn(stop, GUIDE_MS, { immediate: false });

  function guideTo(id: FeatureId): void {
    highlighted.value = id;
    guided.value = id;
    timer.start();
  }

  // In the capture phase: some buttons keep their clicks for themselves
  useEventListener(
    "click",
    ({ target }: MouseEvent) => {
      if (
        guided.value !== undefined &&
        target instanceof Element &&
        isButtonOf(guided.value, target)
      ) {
        timer.stop();
        stop();
      }
    },
    { capture: true },
  );

  return { highlighted, guideTo };
}

export { useFeatureHighlight };
