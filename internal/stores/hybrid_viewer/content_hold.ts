import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { onScopeDispose } from "vue";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";

// A duplicated viewer lists its content before the viewer holds it: what names these data in a request (the filters)
// Waits until they are added
interface ContentHold {
  hold: () => void;
  release: () => void;
  untilReleased: () => Promise<void>;
}

function createContentHold(): ContentHold {
  let held: PromiseWithResolvers<undefined> | undefined = undefined;

  function release(): void {
    held?.resolve(undefined);
    held = undefined;
  }

  // Nothing waits forever for a viewer closed before its content is added
  onScopeDispose(release);

  return {
    hold: (): void => {
      held ??= Promise.withResolvers<undefined>();
    },
    release,
    untilReleased: async (): Promise<void> => {
      await held?.promise;
    },
  };
}

// One instance per viewer, see runInViewerScope
function useContentHold(viewerId: ViewerId): ContentHold {
  return runInViewerScope(viewerId, "contentHold", createContentHold);
}

export { useContentHold };
