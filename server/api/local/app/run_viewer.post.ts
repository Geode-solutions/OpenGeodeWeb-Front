// Node imports

// Third party imports
import { useRuntimeConfig } from "nitropack/runtime";

// Local imports
import {
  addMicroserviceMetadatas,
  runViewer,
} from "@geode/opengeodeweb-front/server/utils/microservices.ts";
import type { ViewerIdleExit } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";
import { appMode } from "@geode/opengeodeweb-front/shared/app_mode.ts";
import { cleanupBackend } from "@geode/opengeodeweb-front/server/utils/cleanup.ts";
import { defineTypedEventHandler } from "@geode/opengeodeweb-front/server/utils/typed_handler.ts";
import { getMicroservicesToken } from "@geode/opengeodeweb-front/server/utils/microservices_token.ts";
import { isGeneratedProjectFolderPath } from "@geode/opengeodeweb-front/server/utils/path.ts";
import schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";

const BROWSER_IDLE_TIMEOUT_SECONDS = 300;

// In the browser, every page load launches its own back and viewer, and nothing tells the server when the
// Page is closed: the viewer exits once no page is connected, and takes the back and the project folder
// With it. The desktop app cleans up by itself when its window closes.
function idleExitOf(projectFolderPath: string): ViewerIdleExit | undefined {
  if (
    useRuntimeConfig().public.MODE !== appMode.BROWSER ||
    !isGeneratedProjectFolderPath(projectFolderPath)
  ) {
    return undefined;
  }
  return {
    timeoutSeconds: BROWSER_IDLE_TIMEOUT_SECONDS,
    onExit: async (): Promise<void> => {
      await cleanupBackend(projectFolderPath);
    },
  };
}

export default defineTypedEventHandler(
  schemas.api.local.app.run_viewer,
  async ({ COMMAND_VIEWER, NUXT_ROOT_PATH, args }) => {
    const port = await runViewer(COMMAND_VIEWER, NUXT_ROOT_PATH, {
      ...args,
      idleExit: idleExitOf(args.projectFolderPath),
    });
    addMicroserviceMetadatas(args.projectFolderPath, {
      type: "viewer",
      name: COMMAND_VIEWER,
      port,
    });
    return { statusCode: 200, port, token: getMicroservicesToken() };
  },
);
