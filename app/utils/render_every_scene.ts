import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";

// A global setting, such as the basemap, is drawn by every scene
async function renderEveryScene(): Promise<void> {
  await Promise.all(
    useScenesStore().scenes.map(async (scene) => {
      await useHybridViewerStore(scene.id).remoteRender();
    }),
  );
}

export { renderEveryScene };
