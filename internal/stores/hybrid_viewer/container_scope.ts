import { type EffectScope, effectScope, onScopeDispose } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";

// The listeners of the container, some of them on the window, stop when the viewer closes or gets another container.
// SetContainer is called after an await: no component scope would stop them
function useContainerScope(viewerId: ViewerId): { restart: () => EffectScope } {
  return runInViewerScope(viewerId, "hybridViewerContainer", () => {
    let listeners: EffectScope | undefined = undefined;
    onScopeDispose(() => {
      listeners?.stop();
    });
    return {
      restart: (): EffectScope => {
        listeners?.stop();
        listeners = effectScope(true);
        return listeners;
      },
    };
  });
}

export { useContainerScope };
