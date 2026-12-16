// Third party imports
import { vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Viewer 1 about to be created, its viewer microservice connected and giving it a view stream
function connectedViewer(): ReturnType<typeof useHybridViewerStore> {
  const viewerStore = useViewerStore();
  viewerStore.ws_connect = mockAs<typeof viewerStore.ws_connect>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  const viewStream = {
    onImageReady: vi.fn<() => void>(),
    get: (): object => ({ imageDecodingPool: [] }),
    delete: vi.fn<() => void>(),
  };
  viewerStore.client = mockAs<typeof viewerStore.client>({
    getImageStream: (): object => ({ createViewStream: (): object => viewStream }),
  });
  return useHybridViewerStore("viewer_1");
}

export { connectedViewer };
