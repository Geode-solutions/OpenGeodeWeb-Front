// Third party imports
import { type VueWrapper, flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import Launcher from "@ogw_front/components/Launcher.vue";
import Loading from "@ogw_front/components/Loading.vue";
import { appMode } from "@ogw_shared/app_mode";
import { createBackend } from "@ogw_front/utils/backend_lifecycle";
import { getCloudUrlParam } from "@ogw_front/utils/cloud";
import { useInfraStore } from "@ogw_front/stores/infra";

// The launcher only decides when to create the backend: the creation itself is mocked
vi.mock(import("@ogw_front/utils/backend_lifecycle"), () => ({
  createBackend: vi.fn<typeof createBackend>().mockResolvedValue(undefined),
}));

// The other helpers stay real: the cloud token plugin runs them when the Nuxt app starts
vi.mock(import("@ogw_front/utils/cloud"), async (importOriginal) => ({
  ...(await importOriginal()),
  getCloudUrlParam: vi.fn<typeof getCloudUrlParam>().mockReturnValue(undefined),
}));

const TOKEN = "token";
const REFRESHED_TOKEN = "refreshed-token";
const CLOUD_RUN_HOST = "vease-abc123.europe-west1.run.app";
const AUTH_SLOT = '<div data-testid="authSlot" />';
// An auth slot that shows the load button itself, from the launcher's slot props
const AUTH_SLOT_WITH_LOAD_BUTTON = `<template #auth="{ showLoadButton, loadApp }">
  <button v-if="showLoadButton" data-testid="authSlotLoadButton" @click="loadApp" />
</template>`;

type LauncherProps = InstanceType<typeof Launcher>["$props"];

function mountLauncher(
  props: Partial<LauncherProps> = {},
  pinia = setupActivePinia(),
  authSlot = AUTH_SLOT,
): VueWrapper<InstanceType<typeof Launcher>> {
  return mount(Launcher, {
    props: { appName: "App", ...props },
    slots: { auth: authSlot },
    global: { plugins: [vuetify, pinia], stubs: { Loading: true } },
  });
}

function setMode(mode: string): ReturnType<typeof setupActivePinia> {
  const pinia = setupActivePinia();
  useInfraStore().app_mode = mode;
  return pinia;
}

describe("launcher", () => {
  beforeEach(() => {
    vi.mocked(createBackend).mockClear();
    vi.mocked(getCloudUrlParam).mockReturnValue(undefined);
  });

  describe("without requireAuth", () => {
    test("launches the local microservices on mount", () => {
      const pinia = setMode(appMode.BROWSER);
      mountLauncher({ authToken: TOKEN }, pinia);

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("launches without a user", () => {
      const pinia = setMode(appMode.DESKTOP);
      mountLauncher({}, pinia);

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[undefined]]);
    });

    test("shows the load button to retry a failed launch without a user", async () => {
      vi.mocked(createBackend).mockRejectedValueOnce(new Error("spawn failed"));
      const pinia = setMode(appMode.DESKTOP);
      const wrapper = mountLauncher({}, pinia);
      await flushPromises();

      await wrapper.find('[data-testid="loadAppButton"]').trigger("click");

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[undefined], [undefined]]);
    });
  });

  describe("with requireAuth outside cloud mode", () => {
    test("waits for a user before launching", () => {
      const pinia = setMode(appMode.BROWSER);
      mountLauncher({ requireAuth: true }, pinia);

      expect(createBackend).not.toHaveBeenCalled();
    });

    test("waits for the token of an authenticated user", () => {
      const pinia = setMode(appMode.BROWSER);
      mountLauncher({ requireAuth: true, isUserAuthenticated: true }, pinia);

      expect(createBackend).not.toHaveBeenCalled();
    });

    test("launches once a user and a token are there", async () => {
      const pinia = setMode(appMode.DESKTOP);
      const wrapper = mountLauncher({ requireAuth: true }, pinia);

      await wrapper.setProps({ isUserAuthenticated: true, authToken: TOKEN });

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("launches right away when the user is already there", () => {
      const pinia = setMode(appMode.BROWSER);
      mountLauncher({ requireAuth: true, isUserAuthenticated: true, authToken: TOKEN }, pinia);

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("launches only once", async () => {
      const pinia = setMode(appMode.BROWSER);
      const wrapper = mountLauncher({ requireAuth: true }, pinia);

      await wrapper.setProps({ isUserAuthenticated: true, authToken: TOKEN });
      await wrapper.setProps({ authToken: REFRESHED_TOKEN });
      await wrapper.setProps({ isUserAuthenticated: false, authToken: undefined });
      await wrapper.setProps({ isUserAuthenticated: true, authToken: TOKEN });

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("shows no load button", () => {
      const pinia = setMode(appMode.BROWSER);
      const wrapper = mountLauncher(
        { requireAuth: true, isUserAuthenticated: true, authToken: TOKEN },
        pinia,
      );

      expect(wrapper.find('[data-testid="loadAppButton"]').exists()).toBe(false);
    });

    test("shows the load button to retry a failed launch", async () => {
      vi.mocked(createBackend).mockRejectedValueOnce(new Error("spawn failed"));
      const pinia = setMode(appMode.BROWSER);
      const wrapper = mountLauncher(
        { requireAuth: true, isUserAuthenticated: true, authToken: TOKEN },
        pinia,
      );
      await flushPromises();

      await wrapper.find('[data-testid="loadAppButton"]').trigger("click");

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN], [TOKEN]]);
    });
  });

  describe("in cloud mode", () => {
    test("waits for the load button, even with requireAuth", async () => {
      const pinia = setMode(appMode.CLOUD);
      const wrapper = mountLauncher(
        { requireAuth: true, isUserAuthenticated: true, authToken: TOKEN },
        pinia,
      );

      expect(createBackend).not.toHaveBeenCalled();

      await wrapper.find('[data-testid="loadAppButton"]').trigger("click");

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("hands the load button to the auth slot", async () => {
      const pinia = setMode(appMode.CLOUD);
      const wrapper = mountLauncher(
        { loadButtonInAuthSlot: true, isUserAuthenticated: true, authToken: TOKEN },
        pinia,
        AUTH_SLOT_WITH_LOAD_BUTTON,
      );

      expect(wrapper.find('[data-testid="loadAppButton"]').exists()).toBe(false);

      await wrapper.find('[data-testid="authSlotLoadButton"]').trigger("click");

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[TOKEN]]);
    });

    test("tells the auth slot to hide the load button without a user", () => {
      const pinia = setMode(appMode.CLOUD);
      const wrapper = mountLauncher(
        { loadButtonInAuthSlot: true },
        pinia,
        AUTH_SLOT_WITH_LOAD_BUTTON,
      );

      expect(wrapper.find('[data-testid="authSlotLoadButton"]').exists()).toBe(false);
    });

    test("connects a `?cloud_url=` service on mount", () => {
      vi.mocked(getCloudUrlParam).mockReturnValue(CLOUD_RUN_HOST);
      const pinia = setMode(appMode.CLOUD);
      mountLauncher({ requireAuth: true }, pinia);

      expect(vi.mocked(createBackend).mock.calls).toStrictEqual([[undefined]]);
    });
  });

  describe("pending authentication", () => {
    test("shows the loading screen instead of the auth slot", () => {
      const pinia = setMode(appMode.BROWSER);
      const wrapper = mountLauncher({ requireAuth: true, isAuthPending: true }, pinia);

      expect(wrapper.find('[data-testid="authSlot"]').exists()).toBe(false);
      expect(wrapper.findComponent(Loading).exists()).toBe(true);
    });

    test("shows the auth slot once settled", async () => {
      const pinia = setMode(appMode.BROWSER);
      const wrapper = mountLauncher({ requireAuth: true, isAuthPending: true }, pinia);

      await wrapper.setProps({ isAuthPending: false });

      expect(wrapper.find('[data-testid="authSlot"]').exists()).toBe(true);
      expect(wrapper.findComponent(Loading).exists()).toBe(false);
    });
  });
});
