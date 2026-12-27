// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter, which the ofetch module mock below cannot name without importing the module it replaces.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import { appMode } from "@ogw_shared/app_mode";
import { headersSentTo } from "@ogw_tests/unit/helpers/local_launch";
import opengeodeweb_front_schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import { runExtensions } from "@ogw_front/utils/extension";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";
import { useInfraStore } from "@ogw_front/stores/infra";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

const FIREBASE_TOKEN = "firebase-id-token";
const INSTANCE_AUTHORIZATION = { Authorization: "Bearer instance-token" };

function sentHeaders(): unknown[] {
  return vi.mocked($fetch).mock.calls.map(([, options]) => options?.headers);
}

describe("app store instance token", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.mocked($fetch).mockReset();
    vi.mocked($fetch).mockResolvedValue({});
    useInfraStore().set_microservices_token("instance-token");
  });

  test("request and upload send the instance token to the cloud app server", async () => {
    useInfraStore().app_mode = appMode.CLOUD;
    const appStore = useAppStore();
    const schema = opengeodeweb_front_schemas.api.microservice.app.get_is_app_ready;

    await appStore.request({ schema });
    await appStore.upload(new File(["content"], "extension.vext"));

    expect(sentHeaders()).toStrictEqual([INSTANCE_AUTHORIZATION, INSTANCE_AUTHORIZATION]);
  });

  test("request and upload send no token to a local app server", async () => {
    useInfraStore().app_mode = appMode.BROWSER;
    const appStore = useAppStore();
    const schema = opengeodeweb_front_schemas.api.microservice.app.get_is_app_ready;

    await appStore.request({ schema });
    await appStore.upload(new File(["content"], "extension.vext"));

    expect(sentHeaders()).toStrictEqual([{}, {}]);
  });

  test("the cloud extensions run with the instance token, not the Firebase one", async () => {
    useInfraStore().app_mode = appMode.CLOUD;

    await runExtensions(FIREBASE_TOKEN);

    expect(headersSentTo("api/cloud/extensions/run")).toStrictEqual(INSTANCE_AUTHORIZATION);
  });

  test("the local extensions run with the Firebase token", async () => {
    useInfraStore().app_mode = appMode.BROWSER;

    await runExtensions(FIREBASE_TOKEN);

    expect(headersSentTo("api/local/extensions/run")).toStrictEqual({
      Authorization: `Bearer ${FIREBASE_TOKEN}`,
    });
  });
});
