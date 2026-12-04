// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

const shownViewer = vi.hoisted(() => vi.fn<() => Promise<unknown>>());

vi.mock(import("@ogw_internal/stores/hybrid_viewer/scene") as Promise<unknown>, async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    "@ogw_internal/stores/hybrid_viewer/scene",
  );
  const references = { style: {} };
  const interactor = { disable: vi.fn<() => void>(), delete: vi.fn<() => void>() };
  const renderWindow = {
    getInteractor: (): object => interactor,
    getApiSpecificRenderWindow: (): object => ({ getReferenceByName: (): object => references }),
    delete: vi.fn<() => void>(),
  };
  return { ...actual, createLocalRenderWindow: (): object => renderWindow };
});
vi.mock(import("@ogw_internal/stores/hybrid_viewer/restore") as Promise<unknown>, async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    "@ogw_internal/stores/hybrid_viewer/restore",
  );
  return { ...actual, shownViewer };
});

vi.setConfig({ testTimeout: 10_000 });

describe("hybrid viewer init", () => {
  test("a viewer closed while it connects creates no view", async () => {
    const viewerStore = useViewerStore();
    viewerStore.ws_connect = mockAs<typeof viewerStore.ws_connect>(
      vi.fn<() => Promise<void>>(async () => {
        await Promise.resolve();
        disposeViewerScope("viewer_1");
      }),
    );
    const hybridViewerStore = useHybridViewerStore("viewer_1");

    await hybridViewerStore.initHybridViewer();

    expect(shownViewer).not.toHaveBeenCalled();
    expect(hybridViewerStore.viewStream).toBeUndefined();
  });
});
