import type { ViewerId, ViewerLink, ViewerRecord } from "./types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { linkedViewers } from "./links";
import { shallowRef } from "vue";

// What the per-viewer stores know of the viewers store: the stores of a viewer cannot import the viewers store, which
// Imports them all. The viewers store registers this port when it is set up, and the stores of a viewer read it
interface ViewersPort {
  viewerIds: () => ViewerId[];
  linkedViewers: (viewerId: ViewerId) => ViewerId[];
  propagateCamera: (viewerId: ViewerId) => Promise<void>;
  recordOf: (viewerId: ViewerId) => ViewerRecord | undefined;
  contentOf: (viewerId: ViewerId) => readonly DataId[];
}

// Until the viewers store is set up there are no viewers: nothing is linked and nothing is shown
const noViewers: ViewersPort = {
  viewerIds: (): ViewerId[] => [],
  linkedViewers: (): ViewerId[] => [],
  propagateCamera: async (): Promise<void> => {
    await Promise.resolve();
  },
  recordOf: (): undefined => undefined,
  contentOf: (): DataId[] => [],
};

// Reactive: what was computed before the viewers store is set up is computed again
const port = shallowRef<ViewersPort>(noViewers);

interface ViewersPortState {
  viewers: { value: ViewerRecord[] };
  contents: { value: Record<ViewerId, DataId[]> };
  links: { value: ViewerLink[] };
}

// The viewers store gives its state and its camera propagation: the port reads the state when it is called
function registerViewersPort(
  state: ViewersPortState,
  propagateCamera: (viewerId: ViewerId) => Promise<void>,
): void {
  port.value = {
    viewerIds: (): ViewerId[] => state.viewers.value.map(({ id }) => id),
    linkedViewers: (viewerId): ViewerId[] => linkedViewers(state.links.value, viewerId),
    propagateCamera,
    recordOf: (viewerId): ViewerRecord | undefined =>
      state.viewers.value.find((record) => record.id === viewerId),
    contentOf: (viewerId): readonly DataId[] => state.contents.value[viewerId] ?? [],
  };
}

function openViewerIds(): ViewerId[] {
  return port.value.viewerIds();
}

// The viewers linked to the viewer on camera: they follow its camera
function linkedViewersOf(viewerId: ViewerId): ViewerId[] {
  return port.value.linkedViewers(viewerId);
}

// The linked viewers take the z-scaling and the camera of the viewer, without propagating them back
async function propagateToLinked(viewerId: ViewerId): Promise<void> {
  await port.value.propagateCamera(viewerId);
}

function viewerRecordOf(viewerId: ViewerId): ViewerRecord | undefined {
  return port.value.recordOf(viewerId);
}

function viewerContentOf(viewerId: ViewerId): readonly DataId[] {
  return port.value.contentOf(viewerId);
}

export type { ViewersPortState };
export {
  linkedViewersOf,
  openViewerIds,
  propagateToLinked,
  registerViewersPort,
  viewerContentOf,
  viewerRecordOf,
};
