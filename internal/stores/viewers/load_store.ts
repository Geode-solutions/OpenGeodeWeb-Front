import type { useViewersStore } from "@ogw_front/stores/viewers";

type ViewersStore = ReturnType<typeof useViewersStore>;

// The viewers store creates the stores of each viewer and talks to the viewer: the stores it creates, and the viewer
// Store, load it when they need it rather than import it, which would make them import each other
async function loadViewersStore(): Promise<ViewersStore> {
  const viewers = await import("@ogw_front/stores/viewers");
  return viewers.useViewersStore();
}

export { loadViewersStore };
