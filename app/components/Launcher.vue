<script setup lang="ts">
import type { AppName, AuthToken } from "@ogw_front/types/server";
import type { ImageSource } from "@ogw_front/types/ui";
import LoadAppButton from "@ogw_front/components/LoadAppButton.vue";
import Loading from "@ogw_front/components/Loading.vue";
import { Status } from "@ogw_front/utils/status";
import { appMode } from "@ogw_shared/app_mode";
import { consola } from "consola";
import { createBackend } from "@ogw_front/utils/backend_lifecycle";
import { getCloudUrlParam } from "@ogw_front/utils/cloud";
import { useInfraStore } from "@ogw_front/stores/infra";

interface Props {
  appName: AppName;
  // Firebase ID token for the cloud launch; required in cloud mode. Also sent with the local launches.
  authToken?: AuthToken;
  isUserAuthenticated?: boolean;
  // True while the authentication state is being restored: the launcher waits instead of showing the auth slot.
  isAuthPending?: boolean;
  // Outside cloud mode, launches the local microservices only once the user is authenticated.
  requireAuth?: boolean;
  // The auth slot shows the load button itself, from its `showLoadButton` and `loadApp` slot props.
  loadButtonInAuthSlot?: boolean;
  logo?: ImageSource;
}
const {
  appName,
  authToken = undefined,
  isUserAuthenticated = false,
  isAuthPending = false,
  requireAuth = false,
  loadButtonInAuthSlot = false,
  logo = "",
} = defineProps<Props>();

const infraStore = useInfraStore();
const isCloud = infraStore.app_mode === appMode.CLOUD;
// The local launch is automatic once the user is authenticated: no "Load the app" button.
const waitsForLogin = requireAuth && !isCloud;
// The automatic launch runs once: a token refresh or a new login must not start the app again
let isLaunchRequested = false;
const hasAutoLaunchFailed = ref(false);

async function autoLaunch(): Promise<void> {
  try {
    await createBackend(authToken);
  } catch (error) {
    hasAutoLaunchFailed.value = true;
    consola.error("Failed to launch the app:", error);
  }
}

if (isCloud) {
  // In cloud mode, wait for the user to authenticate and load the app, unless a `?cloud_url=` link
  // Points at an already running service: that one is connected straight away, without authentication.
  if (getCloudUrlParam() !== undefined) {
    void createBackend(authToken);
  }
} else if (waitsForLogin) {
  watch(
    () => isUserAuthenticated && authToken !== undefined,
    (isReady) => {
      if (!isReady || isLaunchRequested || infraStore.status !== Status.NOT_CREATED) {
        return;
      }
      isLaunchRequested = true;
      void autoLaunch();
    },
    { immediate: true },
  );
} else {
  void autoLaunch();
}

// In cloud mode the user loads the app; elsewhere the button only retries a failed automatic launch
const showLoadButton = computed(() => {
  if (infraStore.status !== Status.NOT_CREATED) {
    return false;
  }
  if (isCloud) {
    return isUserAuthenticated;
  }
  return hasAutoLaunchFailed.value && (isUserAuthenticated || !requireAuth);
});

function loadApp(): Promise<void> {
  return createBackend(authToken);
}
</script>

<template>
  <VContainer class="justify">
    <VRow align-content="center" align="center" justify="center">
      <VCol v-if="!isAuthPending" cols="12" align-self="center">
        <slot name="auth" :showLoadButton="showLoadButton" :loadApp="loadApp" />
      </VCol>
      <VCol v-if="isAuthPending || infraStore.status === Status.CREATING">
        <Loading :logo="logo" :app-name="appName" />
      </VCol>
      <VCol
        v-else-if="showLoadButton && !loadButtonInAuthSlot"
        class="d-flex justify-center align-center"
        cols="12"
        align-self="center"
        z-index="4"
      >
        <LoadAppButton @click="loadApp" />
      </VCol>
    </VRow>
  </VContainer>
</template>
