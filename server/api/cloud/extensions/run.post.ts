// Node imports
import fs from "node:fs";

// Third party imports
import { consola } from "consola";

// Local imports
import {
  type ExtensionLaunch,
  killExtensionBack,
  runExtensionsIsolated,
} from "@geode/opengeodeweb-front/server/utils/run_extensions.ts";
import {
  addMicroserviceMetadatas,
  runExtension,
} from "@geode/opengeodeweb-front/server/utils/microservices.ts";
import {
  extensionBackendPath,
  extensionFolderPath,
} from "@geode/opengeodeweb-front/server/utils/path.ts";
import {
  readExtensionFrontend,
  readExtensionMetadata,
} from "@geode/opengeodeweb-front/server/utils/extension.ts";
import { extensionsConf } from "@geode/opengeodeweb-front/server/utils/app_config.ts";
import { unzipFile } from "@geode/opengeodeweb-front/server/utils/server.ts";

import { defineTypedEventHandler } from "@geode/opengeodeweb-front/server/utils/typed_handler.ts";
import schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";

interface CloudExtensionDescriptor {
  id: string;
  name: string;
  version: string;
  frontendContent: string;
  port: number;
}

async function runSingleExtension(
  extensionPath: string,
  extensionId: string,
  projectFolderPath: string,
): Promise<ExtensionLaunch<CloudExtensionDescriptor>> {
  const unzippedExtensionPath = await unzipFile(
    extensionPath,
    extensionFolderPath(projectFolderPath, extensionId),
  );
  const { id, name, version, backendExecutable, frontendFile } =
    await readExtensionMetadata(unzippedExtensionPath);
  const frontendContent = await readExtensionFrontend(unzippedExtensionPath, frontendFile, id);
  fs.chmodSync(extensionBackendPath(unzippedExtensionPath, backendExecutable), "755");
  const port = await runExtension(id, backendExecutable, unzippedExtensionPath, {
    projectFolderPath,
  });
  addMicroserviceMetadatas(projectFolderPath, {
    type: "back",
    name,
    port,
  });
  return {
    descriptor: { id, name, version, frontendContent, port },
    stop: async (): Promise<void> => {
      await killExtensionBack(projectFolderPath, port);
    },
  };
}

export default defineTypedEventHandler(
  schemas.api.cloud.extensions.run,
  async ({ projectFolderPath, projectName }) => {
    consola.debug("NITRO: runExtensions", { projectFolderPath, projectName });
    const { extensionsArray, failedExtensions } = await runExtensionsIsolated(
      extensionsConf(projectName),
      async (extensionId, extensionPath) => {
        const launch = await runSingleExtension(extensionPath, extensionId, projectFolderPath);
        return launch;
      },
    );

    return { statusCode: 200, extensionsArray, failedExtensions };
  },
);
