import type { TopographyLayer } from "./types.js";
import type { ViewKey } from "./ground_view.js";

interface FailedSources {
  // Whether the same area may be asked again for a view, as some provider did not answer for the layer: not in the rest
  // Where the layer came, as the provider would be as late
  mayAskAgain: (layer: TopographyLayer, view: ViewKey) => boolean;
  // The user wants the layer again: no need to wait for another view
  allow: (layer: TopographyLayer | undefined) => void;
}

function useFailedSources(): FailedSources {
  // The last layer seen, until another view than the one where it came
  let arrival: { layer: TopographyLayer | undefined; view: ViewKey | undefined } | undefined =
    undefined;

  function arrivalOf(layer: TopographyLayer, view: ViewKey): NonNullable<typeof arrival> {
    if (arrival?.layer !== layer) {
      return { layer, view };
    }
    return { layer, view: arrival.view === view ? view : undefined };
  }

  return {
    mayAskAgain: (layer, view) => {
      arrival = arrivalOf(layer, view);
      return arrival.view === undefined && layer.surface.failed_sources.length > 0;
    },
    allow: (layer) => {
      arrival = { layer, view: undefined };
    },
  };
}

export { useFailedSources };
