import type { TopographyLayer, TopographyProvider } from "./types.js";

type Surface = TopographyLayer["surface"];

// The spacings go by steps of about 1.4, and change a little with the latitude
const FINER_RATIO = 0.85;

// A surface to ask over a part of the one shown, which must not get worse
interface CloserSurface {
  // In the order to ask them, none when the surface shown is the best one
  choose: (listed: readonly TopographyProvider[]) => readonly TopographyProvider[];
  isBetter: (answer: Surface) => boolean;
  // Nothing better came, or nothing was asked
  isOver: () => boolean;
}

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

function closerThan({ surface }: TopographyLayer): CloserSurface {
  const hasHoles = surface.missing > 0;
  let isOver = false;

  function mayBeBetter(provider: TopographyProvider): boolean {
    return isFiner(provider, surface) || (hasHoles && provider.id !== surface.source);
  }

  return {
    choose: (listed) => {
      isOver = !listed.some((provider) => mayBeBetter(provider));
      if (isOver) {
        return [];
      }
      return inOrder(listed, surface);
    },
    isBetter: (answer) => {
      const isAnswerFiner = answer.spacing < surface.spacing * FINER_RATIO;
      isOver = !isAnswerFiner && !(hasHoles && answer.source !== surface.source);
      return !isOver;
    },
    isOver: () => isOver,
  };
}

export type { CloserSurface };
export { closerThan };
