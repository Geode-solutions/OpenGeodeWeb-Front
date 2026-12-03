<script setup lang="ts">
import type { AppName, AuthToken } from "@ogw_front/types/server";
import type { ImageSource } from "@ogw_front/types/ui";
import Loading from "@ogw_front/components/Loading.vue";
import { Status } from "@ogw_front/utils/status";
import { appMode } from "@ogw_shared/app_mode";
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
  logo?: ImageSource;
}
const {
  appName,
  authToken = undefined,
  isUserAuthenticated = false,
  isAuthPending = false,
  requireAuth = false,
  logo = "",
} = defineProps<Props>();

const infraStore = useInfraStore();
const isCloud = infraStore.app_mode === appMode.CLOUD;
// The local launch is automatic once the user is authenticated: no "Load the app" button.
const waitsForLogin = requireAuth && !isCloud;

if (isCloud) {
  // In cloud mode, wait for the user to authenticate and load the app, unless a `?cloud_url=` link
  // Points at an already running service: that one is connected straight away, without authentication.
  if (getCloudUrlParam() !== undefined) {
    void createBackend(authToken);
  }
} else if (waitsForLogin) {
  let launch_requested = false;
  watch(
    () => isUserAuthenticated && authToken !== undefined,
    (is_ready) => {
      if (!is_ready || launch_requested || infraStore.status !== Status.NOT_CREATED) {
        return;
      }
      launch_requested = true;
      void createBackend(authToken);
    },
    { immediate: true },
  );
} else {
  void createBackend(authToken);
}

const showLoadButton = computed(
  () => !waitsForLogin && isUserAuthenticated && infraStore.status === Status.NOT_CREATED,
);

function cloudCreateBackend(): Promise<void> {
  return createBackend(authToken);
}
</script>

<template>
  <VContainer class="justify">
    <VRow align-content="center" align="center" justify="center">
      <VCol v-if="!isAuthPending" cols="12" align-self="center">
        <slot name="auth" />
      </VCol>
      <VCol v-if="isAuthPending || infraStore.status === Status.CREATING">
        <Loading :logo="logo" :app-name="appName" />
      </VCol>
      <VCol
        v-else-if="showLoadButton"
        class="d-flex justify-center align-center"
        cols="12"
        align-self="center"
        z-index="4"
      >
        <VBtn
          data-testid="loadAppButton"
          class="load-btn"
          text="Load the app"
          size="x-large"
          color="var(--ogw-launcher-button, white)"
          @click="cloudCreateBackend"
        />
      </VCol>
    </VRow>
  </VContainer>
</template>

<style scoped>
.load-btn {
  padding: 0 40px !important;
  height: 50px !important;
  border-radius: 8px;
  text-transform: none !important;
  font-weight: 600;
  letter-spacing: 0.5px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease !important;
}

.load-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
}
</style>
