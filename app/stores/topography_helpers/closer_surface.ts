import type { TopographyLayer, TopographyProvider } from "./types.js";

type Surface = TopographyLayer["surface"];

// The spacings go by steps of about 1.4, and change a little with the latitude
const FINER_RATIO = 0.85;

// Whether its provider has no finer heights there
function isFinest({ spacing, finest_spacing }: Surface): boolean {
  return spacing <= finest_spacing;
}

function isFiner(provider: TopographyProvider, surface: Surface): boolean {
  if (provider.id === surface.source) {
    return !isFinest(surface);
  }
  return provider.finest_spacing < surface.spacing;
}

// The back gives the first complete surface, else the one with the fewest holes. The provider shown is among them: a
// Coarser one, asked after it, is only given where it has more heights
function inOrder(
  listed: readonly TopographyProvider[],
  surface: Surface,
): readonly TopographyProvider[] {
  const finer = listed.filter((provider) => isFiner(provider, surface));
  const others = listed.filter((provider) => !finer.includes(provider));
  const same = others.filter(({ id }) => id === surface.source);
  return [...finer, ...same, ...others.filter((provider) => !same.includes(provider))];
}

// The providers to ask over a part of the surface shown, in their order: none when it is the best one
function closerProviders(
  surface: Surface,
  listed: readonly TopographyProvider[],
): readonly TopographyProvider[] {
  const hasHoles = surface.missing > 0;
  const mayBeBetter = listed.some(
    (provider) => isFiner(provider, surface) || (hasHoles && provider.id !== surface.source),
  );
  if (!mayBeBetter) {
    return [];
  }
  return inOrder(listed, surface);
}

// The surface shown must not get worse
function isBetter(answer: Surface, surface: Surface): boolean {
  // Its own provider may have more heights there than the one that answered
  if (answer.failed_sources.includes(surface.source)) {
    return false;
  }
  const isAnswerFiner = answer.spacing < surface.spacing * FINER_RATIO;
  return isAnswerFiner || (surface.missing > 0 && answer.source !== surface.source);
}

export { closerProviders, isBetter };
