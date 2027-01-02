import type { ShallowRef } from "vue";
import type { TopographyLayer } from "./types.js";

type Sources = TopographyLayer["surface"]["failed_sources"];

// A provider that did not answer may be down, or refuse too many requests
const WAIT_MILLISECONDS = 60_000;

interface FailedSources {
  // Whether the same area may be asked again, as some provider did not answer for it the last time
  mayAskAgain: () => boolean;
  // The area of the layer was asked again, whether or not the answer replaces it. None failed once they all answered
  answered: (failed: Sources) => void;
  // Nobody answered: the same ones are still missing
  unanswered: () => void;
  // The user wants the layer again: no need to wait
  allow: () => void;
}

// The providers that did not answer the last time the area of the layer was asked
function useFailedSources(layer: Readonly<ShallowRef<TopographyLayer | undefined>>): FailedSources {
  let missing: Sources = [];
  let lastAsked = 0;

  function answered(failed: Sources): void {
    missing = failed;
    lastAsked = Date.now();
  }

  watch(
    layer,
    (shown) => {
      answered(shown?.surface.failed_sources ?? []);
    },
    // Before the view is followed, just after
    { flush: "sync" },
  );

  return {
    mayAskAgain: () => missing.length > 0 && Date.now() - lastAsked >= WAIT_MILLISECONDS,
    answered,
    unanswered: (): void => {
      answered(missing);
    },
    allow: (): void => {
      lastAsked = 0;
    },
  };
}

export { useFailedSources };
