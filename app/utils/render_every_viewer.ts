import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

// A global setting, such as the basemap, is drawn by every viewer
async function renderEveryViewer(): Promise<void> {
  await Promise.all(
    useViewersStore().viewerIdList.map(async (viewerId) => {
      await useHybridViewerStore(viewerId).remoteRender();
    }),
  );
}

export { renderEveryViewer };
