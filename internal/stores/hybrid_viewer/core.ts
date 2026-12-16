import type { ViewStreamLike, vtkOpenGLRenderWindow } from "./vtk_types";
import { Status } from "@ogw_front/utils/status";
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

// The OpenGL render window behind the generic one: its canvas, size and named elements
function requireOpenGLRenderWindow(holder: GenericRenderWindowHolder): vtkOpenGLRenderWindow {
  // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
  const apiSpecificRenderWindow = requireRenderWindow(holder).getApiSpecificRenderWindow();
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
  const openGLRenderWindow = apiSpecificRenderWindow as unknown as vtkOpenGLRenderWindow;
  return openGLRenderWindow;
}

// A closed viewer empties its holder, for good: what awaits across the close stops there. The id alone does not tell it,
// As a viewer opened after a reset takes the same id, with its own holder. A window not opened yet is not released:
// What started before it opens goes on in it
function released(
  holder: GenericRenderWindowHolder,
  renderWindow: VtkGenericRenderWindow | undefined,
): boolean {
  return renderWindow !== undefined && holder.value === undefined;
}

interface HybridViewerCore {
  genericRenderWindow: GenericRenderWindowHolder;
  status: Ref<string>;
  is_moving: Ref<boolean>;
  is_picking: Ref<boolean>;
  viewStream: Ref<ViewStreamLike | undefined>;
  remoteRender: () => Promise<void>;
}

// Vtk.js leaves the images being decoded: loaded after the deletion, they would call the emptied stream
function deleteViewStream(viewStream: ViewStreamLike): void {
  for (const image of viewStream.get("imageDecodingPool").imageDecodingPool) {
    // oxlint-disable-next-line prefer-add-event-listener, no-null -- removes the handler set by vtk.js
    image.onload = null;
  }
  viewStream.delete();
}

function createHybridViewerCore(viewerId: ViewerId): HybridViewerCore {
  const genericRenderWindow = reactive<GenericRenderWindowHolder>({});
  const status = ref(Status.NOT_CREATED);
  const is_moving = ref(false);
  const is_picking = ref(false);
  const viewStream = ref<ViewStreamLike | undefined>(undefined);
  let closed = false;

  // A closed viewer releases its view and its local render window. The interactor may still animate a move,
  // Which must not render the deleted window, and the timers of a move find no window left
  onScopeDispose(() => {
    closed = true;
    if (viewStream.value) {
      deleteViewStream(viewStream.value);
    }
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

  // Renders the viewer's own view only, which is gone once the viewer is closed
  async function remoteRender(): Promise<void> {
    if (closed) {
      return;
    }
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

// Render-window, status and drag/pick state shared across the hybrid viewer's slice composables (app/stores/hybrid_viewer.ts and internal/stores/hybrid_viewer/*), plus the debounced remote-render call they all trigger.
// One instance per viewer, see runInViewerScope
function useHybridViewerCore(viewerId: ViewerId): HybridViewerCore {
  return runInViewerScope(viewerId, "hybridViewerCore", () => createHybridViewerCore(viewerId));
}

export { released, requireOpenGLRenderWindow, requireRenderWindow, useHybridViewerCore };
export type { GenericRenderWindowHolder, HybridViewerCore };
