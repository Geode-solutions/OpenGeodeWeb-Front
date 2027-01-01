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

// Another provider, or its own one when it did not give all it has
function mayFillHoles({ id }: TopographyProvider, surface: Surface): boolean {
  const mayHaveMore = id !== surface.source || surface.failed_sources.includes(id);
  return surface.missing > 0 && mayHaveMore;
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
  const mayBeBetter = listed.some(
    (provider) => isFiner(provider, surface) || mayFillHoles(provider, surface),
  );
  if (!mayBeBetter) {
    return [];
  }
  return inOrder(listed, surface);
}

// The surface shown must not get worse
function isBetter(answer: Surface, surface: Surface, isSameArea: boolean): boolean {
  // The shares without height are only compared over the same area
  const isAsFine = answer.spacing * FINER_RATIO <= surface.spacing;
  if (isSameArea && isAsFine && answer.missing < surface.missing) {
    return true;
  }
  // Its own provider may have more heights there than the one that answered
  if (answer.failed_sources.includes(surface.source)) {
    return false;
  }
  const isAnswerFiner = answer.spacing < surface.spacing * FINER_RATIO;
  return isAnswerFiner || (surface.missing > 0 && answer.source !== surface.source);
}

export { closerProviders, isBetter };
