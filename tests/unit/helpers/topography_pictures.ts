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
}

const GROUND_NAME = "surface-";

// Keeps what the viewer would show at each render: like the real one, an object added is visible, and the maps are
// Draped on what they are told when it renders
function recordPictures({ viewerRequest }: TopographyMocks): Pictures {
  const visible = new Map<string, boolean>();
  const all: Picture[] = [];
  let draped: string[] = [];
  viewerRequest.mockImplementation(async (name, params) => {
    const id = String(params.id);
    if (name === "add_to_viewer") {
      visible.set(id, true);
    } else if (name === "visibility") {
      visible.set(id, params.visibility === true);
    } else if (name === "deregister") {
      visible.delete(id);
    } else if (name === "basemap_drape") {
      draped = mockAs<string[]>(params.data_ids);
    }
    await Promise.resolve();
    return {};
  });
  async function render(): Promise<void> {
    const grounds = [...visible.keys()].filter(
      (id) => id.startsWith(GROUND_NAME) && visible.get(id) === true,
    );
    all.push({ grounds, bare: grounds.filter((id) => !draped.includes(id)) });
    await Promise.resolve();
  }
  const hybridViewerStore = useHybridViewerStore(VIEWER);
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(render);
  // The camera sent again is a picture too
  hybridViewerStore.syncRemoteCameraAsync =
    mockAs<typeof hybridViewerStore.syncRemoteCameraAsync>(render);
  return { all, last: () => all.at(-1) };
}

export type { Picture, Pictures };
export { recordPictures };
