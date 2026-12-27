import { isCloudMode } from "@ogw_front/utils/stores";
import { setAppBaseUrl } from "@ogw_shared/scripts";
import { useAppStore } from "@ogw_front/stores/app";
import { withInstanceToken } from "@ogw_internal/utils/instance_token";

// Tells the app server the url it is reached at. The one of a cloud instance requires the instance token
async function sendAppBaseUrl(): Promise<void> {
  await setAppBaseUrl(useAppStore().base_url, withInstanceToken({ instance_token: isCloudMode() }));
}

export { sendAppBaseUrl };
