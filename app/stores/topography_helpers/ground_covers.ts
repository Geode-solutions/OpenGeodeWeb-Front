import type { TopographyLayer } from "./types.js";
import pTimeout from "p-timeout";

// What is draped on the ground, such as the maps: a new ground is seen with it, never before
interface GroundCover {
  // Ready for this ground, which no viewer shows yet
  prepare: (ground: TopographyLayer) => Promise<void>;
  // Asks the viewer at once to drape it on the ground that is now the layer, without any render
  drape: () => Promise<void>;
}

interface GroundCovers extends GroundCover {
  // Until the scope of the caller ends
  cover: (added: GroundCover) => void;
}

// A map that is slower, or never comes, does not keep the ground from being shown
const LONGEST_WAIT_MILLISECONDS = 2000;

// The maps know the topography, which only knows that something covers it
function useGroundCovers(): GroundCovers {
  const covers = new Set<GroundCover>();

  function cover(added: GroundCover): void {
    covers.add(added);
    onScopeDispose(() => {
      covers.delete(added);
    });
  }

  async function prepareAll(ground: TopographyLayer): Promise<void> {
    await Promise.all(
      [...covers].map(async ({ prepare }) => {
        await prepare(ground);
      }),
    );
  }

  return {
    cover,
    prepare: async (ground) => {
      await pTimeout(prepareAll(ground), {
        milliseconds: LONGEST_WAIT_MILLISECONDS,
        fallback: () => undefined,
      });
    },
    drape: async () => {
      await Promise.all(
        [...covers].map(async ({ drape }) => {
          await drape();
        }),
      );
    },
  };
}

export type { GroundCover, GroundCovers };
export { useGroundCovers };
