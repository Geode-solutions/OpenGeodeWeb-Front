// Third party imports
import { effectScope } from "vue";
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";

// Local imports
import {
  SURFACE_BOUNDS,
  type TopographyMocks,
  VIEWER,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  lightViewableThrough,
  moveLocalCamera,
  useFakeRenderWindow,
} from "@ogw_tests/unit/helpers/hybrid_scene";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
import { mockAs } from "@ogw_tests/utils";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useOnlineView } from "@ogw_front/composables/online_view";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const REST = 1000;
const MAX_SURFACES_PER_VIEW = 3;
const SCREEN_WIDTH = 1000;
const SCREEN_HEIGHT = 800;
const SQUARE_ANGLE = 90;
// The middle of the project area
const CENTRE = { x: 500, y: 1000 };
const GROUND = 300;
// For a camera that high above it: each surface lets see more than the area asked before
const FIRST_DEPTH = 2700;
const DEEPER = 1.7;
// Above the ground: the whole project area is in the view, or 500 m x 400 m of it
const FAR = 3000;
const NEAR = 200;
// What a near view asks, with its margin
const NEAR_AREA = { x_min: 125, y_min: 700, x_max: 875, y_max: 1300 };

const FINER_THAN_ANY_VIEW = 0.001;

// What each viewer shown runs
const interfaces: ReturnType<typeof effectScope>[] = [];
// The width and the height of each of them
const screens = new Map<string, number[]>();

// What a surface tells of its ground
interface Relief {
  lowest: number;
  highest: number;
  missing: number;
  // The finest heights of its provider there
  finest: number;
}

interface View {
  x?: number;
  y?: number;
  distance: number;
  // The turn of the camera around its axis, in radians
  turn?: number;
  // How much the camera sees from top to bottom, in degrees
  angle?: number;
}

// Looks straight down at the ground
function look(
  { x = CENTRE.x, y = CENTRE.y, distance, turn = 0, angle = SQUARE_ANGLE }: View,
  viewerId: string = VIEWER,
): void {
  moveLocalCamera(viewerId, {
    position: [x, y, GROUND + distance],
    focal_point: [x, y, GROUND],
    view_up: [Math.sin(turn), Math.cos(turn), 0],
    view_angle: angle,
    clipping_range: [1, FAR],
  });
}

// Each surface drawn reads the database, which the fake clock does not drive: a read asked after it ends after it.
// The next surface of the same view may then be drawn
async function surfacesDrawn(surfaces: number = MAX_SURFACES_PER_VIEW): Promise<void> {
  await flushPromises();
  if (surfaces > 0) {
    await useDataStore().allItems();
    await surfacesDrawn(surfaces - 1);
  }
}

// The camera stays still for a while, and what it asked is answered
async function wait(milliseconds: number = REST): Promise<void> {
  await surfacesDrawn();
  await vi.advanceTimersByTimeAsync(milliseconds);
  await surfacesDrawn();
}

async function moveTo(view: View, viewerId: string = VIEWER): Promise<void> {
  look(view, viewerId);
  await wait();
}

// A surface over what was asked, on a ground between two heights, flat and complete without them
function surfaceOver(
  id: string,
  { bounds, margin, max_side }: Record<string, unknown>,
  {
    lowest = GROUND,
    highest = GROUND,
    missing = 0,
    finest = FINER_THAN_ANY_VIEW,
  }: Partial<Relief> = {},
): Record<string, unknown> {
  const area = [SURFACE_BOUNDS, mockAs<MapBounds>(bounds)][Number(margin === false)];
  const { x_min, y_min, x_max, y_max } = area ?? SURFACE_BOUNDS;
  return {
    ...surfaceResponse(id, missing),
    asked_bounds: area,
    binary_light_viewable: lightViewableThrough([
      [x_min, y_min, lowest],
      [x_max, y_max, highest],
    ]),
    spacing: Math.max(x_max - x_min, y_max - y_min) / mockAs<number>(max_side),
    finest_spacing: finest,
  };
}

// The back answers every request: "surface-1", "surface-2"... Flat unless the relief of each one is given
function answerSurfaces(
  { topographyRequest }: TopographyMocks,
  reliefOf: (bounds: MapBounds, count: number) => Partial<Relief> = () => ({}),
): void {
  let count = 0;
  topographyRequest.mockReset();
  topographyRequest.mockImplementation(async (params) => {
    await Promise.resolve();
    count += 1;
    const relief = reliefOf(mockAs<MapBounds>(params.bounds), count);
    return surfaceOver(`surface-${count}`, params, relief);
  });
}

// The size of the viewer on the screen, in pixels. Its camera does not move
function resizeViewer(width: number, height: number, viewerId: string = VIEWER): void {
  screens.get(viewerId)?.splice(0, 2, width, height);
  useViewerStore().set_view_size(viewerId, width, height);
}

// The viewer follows its camera, as its interface does, and has a size on the screen
function showViewer(viewerId: string): void {
  const screen = [SCREEN_WIDTH, SCREEN_HEIGHT];
  screens.set(viewerId, screen);
  useFakeRenderWindow(viewerId, screen);
  resizeViewer(SCREEN_WIDTH, SCREEN_HEIGHT, viewerId);
  look({ distance: FAR }, viewerId);
  const scope = effectScope();
  scope.run(() => {
    useOnlineView(viewerId);
  });
  interfaces.push(scope);
}

// To call after each test
function closeViewers(): void {
  for (const scope of interfaces.splice(0)) {
    scope.stop();
  }
  vi.useRealTimers();
}

function openViewer(viewerId: string): void {
  const viewersStore = useViewersStore();
  viewersStore.viewers = [...viewersStore.viewers, { id: viewerId, name: viewerId, view_id: "2" }];
  const hybridViewerStore = useHybridViewerStore(viewerId);
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  showViewer(viewerId);
}

// A project seen whole from above, its topography on, and no request counted yet. Only the delays are faked: the
// Database of the data needs the real clock
async function setupFollowedView(
  mocks: TopographyMocks,
): Promise<ReturnType<typeof useTopographyStore>> {
  await setupTopography(mocks);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  answerSurfaces(mocks);
  showViewer(VIEWER);
  const topographyStore = useTopographyStore();
  await topographyStore.setShown(true);
  await wait();
  mocks.topographyRequest.mockClear();
  return topographyStore;
}

// The areas asked since the topography was shown, to the metre, none for the whole project area
function askedAreas({
  topographyRequest,
}: TopographyMocks): (Record<string, number> | undefined)[] {
  return topographyRequest.mock.calls.map(([{ bounds, margin }]) => {
    if (margin !== false) {
      return undefined;
    }
    const sides = Object.entries(mockAs<Record<string, number>>(bounds));
    return Object.fromEntries(sides.map(([side, value]) => [side, Math.round(value)]));
  });
}

// The lowest height of each surface: lower each time than what the ones before let see
function depthOf(count: number): number {
  return GROUND - FIRST_DEPTH * (DEEPER ** count - 1);
}

export {
  CENTRE,
  FAR,
  GROUND,
  NEAR,
  NEAR_AREA,
  REST,
  answerSurfaces,
  askedAreas,
  closeViewers,
  depthOf,
  look,
  moveTo,
  openViewer,
  resizeViewer,
  setupFollowedView,
  showViewer,
  surfaceOver,
  wait,
};
