// Third party imports
import { type DOMWrapper, type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, type setupActivePinia, vuetify } from "@ogw_tests/utils";
import Controls from "@ogw_front/components/Viewer/ObjectTree/Base/Controls.vue";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import TreeRow from "@ogw_front/components/Viewer/ObjectTree/Base/TreeRow.vue";
import { VIEWER } from "@ogw_tests/unit/helpers/topography_mocks";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const ALL_GROUPS = ["online", "basemap", "PointSet3D", "TriangulatedSurface3D"];

// The page has no size in the tests: every row is rendered
const EVERY_ROW = {
  props: ["items"],
  methods: { scrollToIndex: vi.fn<() => void>() },
  template: `<div><template v-for="(item, index) in items" :key="index">
    <slot :item="item" :index="index" />
  </template></div>`,
};

// The objects tree with every group unfolded
async function mountOnlineTree(
  pinia: ReturnType<typeof setupActivePinia>,
  viewerId: string = VIEWER,
): Promise<VueWrapper> {
  useTreeviewStore(viewerId).setOpened("main", ALL_GROUPS);
  const wrapper = await mountSuspended(GlobalObjects, {
    props: { viewerId },
    global: { plugins: [vuetify, pinia], stubs: { VVirtualScroll: EVERY_ROW } },
  });
  await flushPromises();
  return wrapper;
}

// The titles of the rows, from top to bottom
function rowTitles(wrapper: VueWrapper): string[] {
  return wrapper.findAll('[data-testid="treeItemLabel"]').map((label) => label.text());
}

function row(wrapper: VueWrapper, title: string): DOMWrapper<Element> {
  const found = wrapper
    .findAll('[data-testid="treeRowWrapper"]')
    .find((candidate) => candidate.find('[data-testid="treeItemLabel"]').text() === title);
  if (!found) {
    throw new Error(`No row "${title}" among ${rowTitles(wrapper).join(", ")}`);
  }
  return found;
}

// Whether the tree has an element, by its test id
function isOffered(wrapper: VueWrapper, testId: string): boolean {
  return wrapper.find(`[data-testid="${testId}"]`).exists();
}

type Eye = "hidden" | "indeterminate" | "loading" | "none" | "visible";

const EYES: [Eye, string][] = [
  ["loading", "loadingObjectSpinner"],
  ["visible", "visibleObjectEyeButton"],
  ["hidden", "hiddenObjectEyeButton"],
  ["indeterminate", "indeterminateObjectEyeButton"],
];

function eye(wrapper: VueWrapper, title: string): Eye {
  const element = row(wrapper, title);
  const found = EYES.find(([, testId]) => element.find(`[data-testid="${testId}"]`).exists());
  return found?.[0] ?? "none";
}

function eyeButton(wrapper: VueWrapper, title: string): DOMWrapper<Element> {
  return row(wrapper, title).find('[data-testid$="ObjectEyeButton"]');
}

// Why the eye of a row cannot be used, when it says it
function eyeHint(wrapper: VueWrapper, title: string): string | undefined {
  const [disabledEye] = row(wrapper, title).findAll('[data-testid="disabledEye"]');
  if (disabledEye === undefined) {
    return undefined;
  }
  const treeRow = wrapper
    .findAllComponents(TreeRow)
    .find((candidate) => mockAs<Element>(candidate.element).contains(disabledEye.element));
  return mockAs<string | undefined>(treeRow?.findComponent(InfoTooltip).props("text"));
}

function isDownloading(wrapper: VueWrapper, title: string): boolean {
  return row(wrapper, title).find('[data-testid="downloadingRowSpinner"]').exists();
}

// Every group unfolded but these ones
async function foldOnline(wrapper: VueWrapper, folded: readonly string[]): Promise<void> {
  useTreeviewStore(VIEWER).setOpened(
    "main",
    ALL_GROUPS.filter((group) => !folded.includes(group)),
  );
  await wrapper.vm.$nextTick();
}

async function clickEye(wrapper: VueWrapper, title: string): Promise<void> {
  await eyeButton(wrapper, title).trigger("click");
  await flushPromises();
}

async function searchTree(wrapper: VueWrapper, text: string): Promise<void> {
  wrapper.getComponent(Controls).vm.$emit("update:search", text);
  await flushPromises();
}

export {
  clickEye,
  eye,
  eyeButton,
  eyeHint,
  foldOnline,
  isDownloading,
  isOffered,
  mountOnlineTree,
  row,
  rowTitles,
  searchTree,
};
