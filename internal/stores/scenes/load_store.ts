import type { useScenesStore } from "@ogw_front/stores/scenes";

type ScenesStore = ReturnType<typeof useScenesStore>;

// The scenes store creates the stores of each scene and talks to the viewer: the stores it creates, and the viewer
// Store, load it when they need it rather than import it, which would make them import each other
async function loadScenesStore(): Promise<ScenesStore> {
  const scenes = await import("@ogw_front/stores/scenes");
  return scenes.useScenesStore();
}

export { loadScenesStore };
