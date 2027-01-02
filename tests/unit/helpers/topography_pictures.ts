// Local imports
import { type TopographyMocks, VIEWER } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// What one picture of the viewer shows
interface Picture {
  // The grounds, by their ids
  grounds: string[];
  // The ones among them without any map
  bare: string[];
}

interface Pictures {
  all: Picture[];
  // What the last one shows
  last: () => Picture | undefined;
  // The viewer does not answer this request until the function returned is called
  hold: (name: string) => () => void;
}

const GROUND_NAME = "surface-";

// Before a test records its own
function noPictures(): Pictures {
  return { all: [], last: () => undefined, hold: () => () => undefined };
}

// Keeps what the viewer would show at each render: like the real one, an object added is visible, and the maps are
// Draped on what they are told when it renders, each base on its own list
function recordPictures({ viewerRequest }: TopographyMocks): Pictures {
  const visible = new Map<string, boolean>();
  const all: Picture[] = [];
  const drapedBy = new Map<string, string[]>();
  const held = new Map<string, Promise<unknown>>();
  viewerRequest.mockImplementation(async (name, params) => {
    const id = String(params.id);
    await held.get(name);
    if (name === "add_to_viewer") {
      visible.set(id, true);
    } else if (name === "visibility") {
      visible.set(id, params.visibility === true);
    } else if (name === "deregister") {
      visible.delete(id);
      drapedBy.delete(id);
    } else if (name === "apply_basemap" && params.detail_of === undefined) {
      drapedBy.set(id, []);
    } else if (name === "basemap_drape" && drapedBy.has(id)) {
      drapedBy.set(id, mockAs<string[]>(params.data_ids));
    }
    await Promise.resolve();
    return {};
  });
  async function render(): Promise<void> {
    const grounds = [...visible.keys()].filter(
      (id) => id.startsWith(GROUND_NAME) && visible.get(id) === true,
    );
    const draped = new Set([...drapedBy.values()].flat());
    all.push({ grounds, bare: grounds.filter((id) => !draped.has(id)) });
    await Promise.resolve();
  }
  const hybridViewerStore = useHybridViewerStore(VIEWER);
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(render);
  // The camera sent again is a picture too
  hybridViewerStore.syncRemoteCameraAsync =
    mockAs<typeof hybridViewerStore.syncRemoteCameraAsync>(render);
  function hold(name: string): () => void {
    const { promise, resolve } = Promise.withResolvers<unknown>();
    held.set(name, promise);
    return () => {
      resolve({});
    };
  }
  return { all, last: () => all.at(-1), hold };
}

export type { Picture, Pictures };
export { noPictures, recordPictures };
