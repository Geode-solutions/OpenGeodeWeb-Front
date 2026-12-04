import { type ComputedRef, type Ref, computed } from "vue";
import type { ViewerId, ViewerLink, ViewerMode, ViewerRecord } from "./types";
import { isEveryViewerSynced, syncEveryViewer } from "./links";

interface ViewersLayoutContext {
  viewers: Ref<ViewerRecord[]>;
  links: Ref<ViewerLink[]>;
  createViewer: (mode: ViewerMode, sourceId: ViewerId) => Promise<ViewerId>;
  closeViewer: (viewerId: ViewerId) => Promise<void>;
  propagateCamera: (viewerId: ViewerId) => Promise<void>;
  // Runs a task after the pending lifecycle actions of the viewers store, which createViewer and closeViewer here
  // Do not wait for: they are the unqueued ones, called from inside a queued task
  runExclusive: <Result>(task: () => Promise<Result>) => Promise<Result>;
}

interface ViewersLayout {
  everyViewerSynced: ComputedRef<boolean>;
  syncEveryCamera: (synced: boolean) => Promise<void>;
  setViewerCount: (count: number) => Promise<void>;
}

// The app-level controls of the viewers: how many are shown, and whether they all share one camera
function useViewersLayout(context: ViewersLayoutContext): ViewersLayout {
  const { viewers, links } = context;
  const everyViewerSynced = computed(() =>
    isEveryViewerSynced(
      links.value,
      viewers.value.map((viewer) => viewer.id),
    ),
  );

  // Every viewer takes the camera of the first one, or each viewer gets its own camera back
  async function syncEveryCamera(synced: boolean): Promise<void> {
    if (!synced) {
      links.value = [];
      return;
    }
    const viewerIds = viewers.value.map((viewer) => viewer.id);
    links.value = syncEveryViewer(links.value, viewerIds);
    const [first] = viewerIds;
    if (first !== undefined) {
      await context.propagateCamera(first);
    }
  }

  async function resizeViewers(count: number): Promise<void> {
    const synced = everyViewerSynced.value;
    while (viewers.value.length < count) {
      const [first] = viewers.value;
      if (!first) {
        return;
      }
      // oxlint-disable-next-line no-await-in-loop -- each new viewer takes the lowest free name in turn
      await context.createViewer("duplicate", first.id);
    }
    if (synced) {
      links.value = syncEveryViewer(
        links.value,
        viewers.value.map((viewer) => viewer.id),
      );
    }
    while (viewers.value.length > Math.max(count, 1)) {
      const last = viewers.value.at(-1);
      if (!last) {
        return;
      }
      // oxlint-disable-next-line no-await-in-loop -- a viewer closes after the previous one is gone
      await context.closeViewer(last.id);
    }
  }

  // New viewers duplicate the first one, and link to their neighbours when every viewer is synced; the last
  // Viewers close first. The whole resize is one queued action: a quick second resize starts from its result
  async function setViewerCount(count: number): Promise<void> {
    await context.runExclusive(async () => {
      await resizeViewers(count);
    });
  }

  return { everyViewerSynced, syncEveryCamera, setViewerCount };
}

export { useViewersLayout };
