import { type MapBounds, covers } from "@ogw_front/utils/visible_map_area";
import type { TopographyLayer, TopographyProvider } from "./types.js";

type Surface = TopographyLayer["surface"];

// The spacings go by steps of about 1.4, and change a little with the latitude
const FINER_RATIO = 0.85;

// An area where these providers gave nothing better than a surface
interface TriedArea {
  area: MapBounds;
  sources: readonly Surface["source"][];
}

// A surface to ask over a part of the one shown, which must not get worse
interface CloserSurface {
  // In the order to ask them, none when the surface shown is the best one
  choose: (listed: readonly TopographyProvider[]) => readonly TopographyProvider[];
  isBetter: (answer: Surface) => boolean;
  // Nothing better came, or nothing was asked
  isOver: () => boolean;
}

interface CloserSurfaces {
  closerOver: (shown: TopographyLayer, area: MapBounds) => CloserSurface;
  // Everything may be asked again
  forget: () => void;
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

function useCloserSurfaces(): CloserSurfaces {
  let tried = new WeakMap<TopographyLayer, TriedArea[]>();

  function closerOver(shown: TopographyLayer, area: MapBounds): CloserSurface {
    const { surface } = shown;
    const hasHoles = surface.missing > 0;
    let asked: readonly TopographyProvider[] = [];
    let isOver = false;

    function isTried({ id }: TopographyProvider): boolean {
      const areas = tried.get(shown) ?? [];
      return areas.some((last) => last.sources.includes(id) && covers(last.area, area));
    }

    function mayBeBetter(provider: TopographyProvider): boolean {
      const mayFillHoles = hasHoles && provider.id !== surface.source;
      return (isFiner(provider, surface) || mayFillHoles) && !isTried(provider);
    }

    return {
      choose: (listed) => {
        isOver = !listed.some((provider) => mayBeBetter(provider));
        if (isOver) {
          return [];
        }
        asked = inOrder(listed, surface);
        return asked;
      },
      isBetter: (answer) => {
        const isAnswerFiner = answer.spacing < surface.spacing * FINER_RATIO;
        if (isAnswerFiner || (hasHoles && answer.source !== surface.source)) {
          return true;
        }
        isOver = true;
        // Not the provider shown: it may still have finer heights, and not have answered
        const sources = asked.map(({ id }) => id).filter((id) => id !== surface.source);
        tried.set(shown, [...(tried.get(shown) ?? []), { area, sources }]);
        return false;
      },
      isOver: () => isOver,
    };
  }

  return {
    closerOver,
    forget: () => {
      tried = new WeakMap();
    },
  };
}

export type { CloserSurface };
export { useCloserSurfaces };
