// Third party imports
import { commands } from "vitest/browser";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import ViewerApp from "@ogw_tests/browser/components/ViewerApp.vue";
import { appMode } from "@ogw_shared/app_mode";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useInfraStore } from "@ogw_front/stores/infra";
import { useViewerStore } from "@ogw_front/stores/viewer";

const APP_TEST_ID = "ogwApp";

let projectFolderPath: string | undefined = undefined;
// Only the tests of several viewers show the layout switcher: the screenshots of the others stay as they were
let layoutSwitcher = false;

// Called by a test file before its tests
function showLayoutSwitcher(): void {
  layoutSwitcher = true;
}

// Starts a back and a viewer for this test file and hosts the real viewer, like the e2e app does
async function startViewerApp(): Promise<void> {
  // The test pages share the local storage of the origin (e.g. the CRS favorites): start empty, before any
  // Store reads it
  localStorage.clear();
  const microservices = await commands.startMicroservices();
  ({ projectFolderPath } = microservices);
  const infraStore = useInfraStore();
  const backStore = useBackStore();
  const viewerStore = useViewerStore();
  // The microservices run locally, on plain http/ws
  infraStore.app_mode = appMode.BROWSER;
  infraStore.set_microservices_token(microservices.token);
  infraStore.register_microservice(backStore);
  infraStore.register_microservice(viewerStore);
  backStore.default_local_port = String(microservices.backPort);
  viewerStore.default_local_port = String(microservices.viewerPort);
  // The test pages share the IndexedDB of the origin: start empty
  await useDataStore().clear();
  await viewerStore.ws_connect();
  // Vue Test Utils stubs <Transition> with a <transition-stub> element by default: it breaks Vuetify's direct
  // Child selectors (the tooltip background is `.v-tooltip > .v-overlay__content`), so the real one is kept
  await mountSuspended(ViewerApp, {
    attachTo: document.body,
    props: { layoutSwitcher },
    global: { stubs: { transition: false, "transition-group": false } },
  });
}

async function stopViewerApp(): Promise<void> {
  if (projectFolderPath !== undefined) {
    await commands.stopMicroservices(projectFolderPath);
  }
}

export { APP_TEST_ID, showLayoutSwitcher, startViewerApp, stopViewerApp };
