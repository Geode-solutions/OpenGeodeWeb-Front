import { Status } from "@ogw_front/utils/status";
import type { ViewStreamLike } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { vtkGenericRenderWindow as VtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface GenericRenderWindowHolder {
  value?: VtkGenericRenderWindow;
}

// `genericRenderWindow.value` is only ever read from these functions after the viewer has been initialized (see app/stores/hybrid_viewer.ts's initHybridViewer), so requireRenderWindow throwing on that path would indicate a real bug rather than an expected state.
function requireRenderWindow(holder: GenericRenderWindowHolder): VtkGenericRenderWindow {
  if (!holder.value) {
    throw new Error("genericRenderWindow accessed before the viewer was initialized");
  }
  return holder.value;
}

interface HybridViewerCore {
  genericRenderWindow: GenericRenderWindowHolder;
  status: Ref<string>;
  is_moving: Ref<boolean>;
  is_picking: Ref<boolean>;
  viewStream: Ref<ViewStreamLike | undefined>;
  remoteRender: () => Promise<void>;
}

function createHybridViewerCore(viewerId: ViewerId): HybridViewerCore {
  const genericRenderWindow = reactive<GenericRenderWindowHolder>({});
  const status = ref(Status.NOT_CREATED);
  const is_moving = ref(false);
  const is_picking = ref(false);
  const viewStream = ref<ViewStreamLike | undefined>(undefined);

  // A closed viewer releases its view and its local render window. The interactor may still animate a move,
  // Which must not render the deleted window, and the timers of a move find no window left
  onScopeDispose(() => {
    viewStream.value?.delete();
    const renderWindow = genericRenderWindow.value;
    genericRenderWindow.value = undefined;
    if (renderWindow) {
      const interactor = renderWindow.getInteractor();
      interactor.disable();
      // The render window unbinds the interactor from its container: the interactor goes after it
      renderWindow.delete();
      interactor.delete();
    }
  });

  let renderPromise: Promise<void> | undefined = undefined;
  let renderPending = false;

  // Renders the viewer's own view only
  async function remoteRender(): Promise<void> {
    if (renderPromise) {
      renderPending = true;
      await renderPromise;
      return;
    }

    renderPromise = (async (): Promise<void> => {
      try {
        const viewerStore = useViewerStore();
        const schema = viewer_schemas.opengeodeweb_viewer.viewer.render;
        await viewerStore.request({ schema, params: { viewer_id: viewerId } });
      } finally {
        renderPromise = undefined;
        if (renderPending) {
          renderPending = false;
          await remoteRender();
        }
      }
    })();
    return renderPromise;
  }

  return {
    genericRenderWindow,
    status,
    is_moving,
    is_picking,
    viewStream,
    remoteRender,
  };
}

// Render-window, status and drag/pick state shared across the hybrid viewer's slice composables (app/stores/hybrid_viewer.ts and internal/stores/hybrid_viewer/*), plus the debounced remote-render call they all trigger. One instance per viewer (runInViewerScope, not a Pinia store) so those slices can depend on it directly instead of on the composed hybridViewer store, which would create an import cycle; a real Pinia store here would also pull its own $id/$patch/... properties into the composed store's spread and collapse its inferred type.
function useHybridViewerCore(viewerId: ViewerId): HybridViewerCore {
  return runInViewerScope(viewerId, "hybridViewerCore", () => createHybridViewerCore(viewerId));
}

export { requireRenderWindow, useHybridViewerCore };
export type { GenericRenderWindowHolder, HybridViewerCore };
