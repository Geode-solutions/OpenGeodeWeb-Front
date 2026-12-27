// Third party imports
import { $fetch, type FetchRequest } from "ofetch";
import { vi } from "vitest";

// Local imports
import { appMode } from "@ogw_shared/app_mode";
import { respondWithSuccess } from "@ogw_tests/unit/helpers/fetch_response";
import { useBackStore } from "@ogw_front/stores/back";
import { useInfraStore } from "@ogw_front/stores/infra";
import { useViewerStore } from "@ogw_front/stores/viewer";

const SET_APP_BASE_URL = "api/microservice/app/set_app_base_url";
const SPAWNING_ROUTES = [
  "api/local/app/run_back",
  "api/local/app/run_viewer",
  "api/local/extensions/run",
];
// What the app server answers to each request of a local launch
const LOCAL_RESPONSES: Record<string, object> = {
  "api/local/app/project_folder_path": { projectFolderPath: "/project" },
  [SET_APP_BASE_URL]: {},
  "api/local/app/run_back": { port: 5001, token: "instance-token" },
  "api/local/app/run_viewer": { port: 1234, token: "instance-token" },
  "api/local/extensions/run": { extensionsArray: [], failedExtensions: [] },
};

function routeOf(request: FetchRequest): string {
  return typeof request === "string" ? request : request.url;
}

// Answers every request of a local launch, and registers the back and viewer launches with a
// No-op connect so the test stops at the requests the launch sends. Needs `ofetch` mocked.
function setupLocalLaunch(): void {
  const infraStore = useInfraStore();
  const backStore = useBackStore();
  const viewerStore = useViewerStore();
  infraStore.app_mode = appMode.BROWSER;
  infraStore.register_microservice({
    $id: "back",
    launch: backStore.launch,
    connect: vi.fn<() => void>(),
  });
  infraStore.register_microservice({
    $id: "viewer",
    launch: viewerStore.launch,
    connect: vi.fn<() => void>(),
  });
  vi.mocked($fetch).mockImplementation(async (request, options) => {
    const data = LOCAL_RESPONSES[routeOf(request)] ?? {};
    await respondWithSuccess(options, request, data);
    return data;
  });
}

function headersSentTo(route: string): unknown {
  const call = vi.mocked($fetch).mock.calls.find(([request]) => routeOf(request) === route);
  return call?.[1]?.headers;
}

export { SET_APP_BASE_URL, SPAWNING_ROUTES, headersSentTo, setupLocalLaunch };
