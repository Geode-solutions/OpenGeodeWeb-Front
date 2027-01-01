// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { mockAs } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const VIEWER = "viewer_1";
const DATA_ID = "points";
const DATA_BOUNDS = { x_min: 0, y_min: 0, x_max: 1000, y_max: 2000 };
// The surface covers a margin around the data
const SURFACE_BOUNDS = { x_min: -100, y_min: -200, x_max: 1100, y_max: 2200 };
const HIGHEST = 400;

const FRANCE = {
  id: "ign_rge_alti",
  name: "IGN RGE ALTI",
  provider: "IGN",
  country: "FR",
  host: "data.example.fr",
  licence: "Licence Ouverte 2.0, https://example.fr/licence",
  exportable: true,
  equivalent_protection: true,
  finest_spacing: 1,
};
const UNITED_STATES = {
  ...FRANCE,
  id: "usgs_3dep",
  name: "USGS 3DEP",
  provider: "USGS",
  country: "US",
  equivalent_protection: false,
};

type RequestFn = (params: Record<string, unknown>) => Promise<unknown>;

interface TopographyMocks {
  providersRequest: Mock<RequestFn>;
  topographyRequest: Mock<RequestFn>;
  addRequest: Mock<RequestFn>;
  deleteRequest: Mock<RequestFn>;
  // Each build of the maps
  buildRequest: Mock<RequestFn>;
  // What the viewer is asked, by the last part of the name of its request
  viewerRequest: Mock<(name: string, params: Record<string, unknown>) => Promise<unknown>>;
}

// What a viewer draws over the given ground bounds
function drawnOver({
  x_min,
  x_max,
  y_min,
  y_max,
}: typeof DATA_BOUNDS): ReturnType<typeof entryWithBounds> {
  return entryWithBounds([x_min, x_max, y_min, y_max, 0, HIGHEST]);
}

function surfaceResponse(id: string, missing = 0): Record<string, unknown> {
  return {
    id,
    geode_id: `geode-${id}`,
    name: "Topography (IGN RGE ALTI)",
    geode_object_type: "TriangulatedSurface3D",
    viewer_object_type: "mesh",
    is_viewable: true,
    binary_light_viewable: "",
    native_file: "surface.og_tsf3d",
    crs: LAMBERT,
    source: FRANCE.id,
    attribution: "IGN - RGE ALTI, Licence Ouverte 2.0",
    licence: FRANCE.licence,
    height_reference: "NGF-IGN69",
    spacing: 5,
    finest_spacing: 1,
    missing,
    failed_sources: [],
    asked_bounds: SURFACE_BOUNDS,
  };
}

// The first surfaces the back creates: "surface-1", then "surface-2"
function createTopographyMocks(): TopographyMocks {
  return {
    providersRequest: vi.fn<RequestFn>().mockResolvedValue({ providers: [FRANCE] }),
    topographyRequest: vi
      .fn<RequestFn>()
      .mockResolvedValueOnce(surfaceResponse("surface-1"))
      .mockResolvedValueOnce(surfaceResponse("surface-2")),
    addRequest: vi.fn<RequestFn>().mockResolvedValue({}),
    deleteRequest: vi.fn<RequestFn>().mockResolvedValue({}),
    buildRequest: vi.fn<RequestFn>().mockImplementation(async ({ maps }) => {
      await Promise.resolve();
      const built = mockAs<string[]>(maps).map((map) => ({ map }));
      return { id: "basemap-1", columns: 1, rows: 1, maps: built, failed_maps: [] };
    }),
    viewerRequest: vi
      .fn<(name: string, params: Record<string, unknown>) => Promise<unknown>>()
      .mockResolvedValue({}),
  };
}

function resolved(): Mock<() => Promise<void>> {
  return vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
}

// How the viewer answers one of its requests, by the last part of its name. The others are answered at once
function answerViewer(
  { viewerRequest }: TopographyMocks,
  name: string,
  answer: (params: Record<string, unknown>) => Promise<unknown>,
): void {
  viewerRequest.mockImplementation(async (asked, params) => {
    if (asked === name) {
      await answer(params);
    }
    return {};
  });
}

// The viewer refuses one of its requests for some of the viewers, once the given promise is settled
function refuseViewers(
  mocks: TopographyMocks,
  name: string,
  isRefused: (viewerId: unknown) => boolean,
  ready: Promise<unknown> = Promise.resolve(),
): void {
  answerViewer(mocks, name, async ({ viewer_id }) => {
    await ready;
    if (isRefused(viewer_id)) {
      throw new Error("Refused");
    }
  });
}

// The viewer answers everything, and each viewer draws the data it is given
function mockViewers({ viewerRequest }: TopographyMocks): void {
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(
    async ({ schema, params }: { schema: { $id: string }; params: Record<string, unknown> }) => {
      const answer = await viewerRequest(schema.$id.split(".").at(-1) ?? "", params);
      return answer;
    },
  );
  useViewersStore().$patch({ viewers: [{ id: VIEWER, name: "Viewer 1", view_id: "view_1" }] });
  const hybridViewerStore = useHybridViewerStore(VIEWER);
  const hybridDb = useHybridDb(VIEWER);
  for (const dataId of Object.keys(hybridDb)) {
    Reflect.deleteProperty(hybridDb, dataId);
  }
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(resolved());
  hybridViewerStore.refineItem = mockAs<typeof hybridViewerStore.refineItem>(resolved());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(async (id: string) => {
    await Promise.resolve();
    hybridDb[id] = drawnOver(SURFACE_BOUNDS);
    if (id === DATA_ID) {
      hybridDb[id] = drawnOver(DATA_BOUNDS);
    }
  });
  hybridViewerStore.removeItem = mockAs<typeof hybridViewerStore.removeItem>(async (id: string) => {
    await Promise.resolve();
    Reflect.deleteProperty(hybridDb, id);
  });
  const dataStyleStore = useDataStyleStore(VIEWER);
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(resolved());
  dataStyleStore.applyDefaultStyle = mockAs<typeof dataStyleStore.applyDefaultStyle>(resolved());
  dataStyleStore.removeDataStyle = mockAs<typeof dataStyleStore.removeDataStyle>(resolved());
  dataStyleStore.setVisibility = mockAs<typeof dataStyleStore.setVisibility>(resolved());
}

export type { TopographyMocks };
export {
  DATA_BOUNDS,
  DATA_ID,
  FRANCE,
  SURFACE_BOUNDS,
  UNITED_STATES,
  VIEWER,
  answerViewer,
  createTopographyMocks,
  drawnOver,
  mockViewers,
  refuseViewers,
  surfaceResponse,
};
