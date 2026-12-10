// Node imports
import fs from "node:fs";

// Third party imports

// Local imports
import {
  type ExtensionLaunch,
  killExtensionBack,
  runExtensionsIsolated,
} from "@geode/opengeodeweb-front/server/utils/run_extensions.ts";
import {
  addMicroserviceMetadatas,
  runBack,
  runExtensionServer,
} from "@geode/opengeodeweb-front/server/utils/microservices.ts";
import {
  extensionBackendPath,
  extensionFolderPath,
  extensionServerEntryPath,
} from "@geode/opengeodeweb-front/server/utils/path.ts";
import {
  readExtensionFrontend,
  readExtensionMetadata,
} from "@geode/opengeodeweb-front/server/utils/extension.ts";
import { extensionsConf } from "@geode/opengeodeweb-front/server/utils/app_config.ts";
import { killChild } from "@geode/opengeodeweb-front/server/utils/child_registry.ts";
import { setExtensionServerPort } from "@geode/opengeodeweb-front/server/utils/server_config.ts";
import { unzipFile } from "@geode/opengeodeweb-front/server/utils/server.ts";

import { defineTypedEventHandler } from "@geode/opengeodeweb-front/server/utils/typed_handler.ts";
import schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";

interface LocalExtensionDescriptor {
  id: string;
  name: string;
  version: string;
  frontendContent: string;
  port: number;
  serverPort: number | undefined;
}

async function runSingleExtension(
  extensionPath: string,
  extensionId: string,
  projectFolderPath: string,
): Promise<ExtensionLaunch<LocalExtensionDescriptor>> {
  const unzippedExtensionPath = await unzipFile(
    extensionPath,
    extensionFolderPath(projectFolderPath, extensionId),
  );
  const { id, name, version, backendExecutable, server, frontendFile } =
    await readExtensionMetadata(unzippedExtensionPath);
  const frontendContent = await readExtensionFrontend(unzippedExtensionPath, frontendFile, id);

  fs.chmodSync(extensionBackendPath(unzippedExtensionPath, backendExecutable), "755");
  const port = await runBack(backendExecutable, unzippedExtensionPath, {
    projectFolderPath,
  });
  addMicroserviceMetadatas(projectFolderPath, {
    type: "back",
    name,
    port,
  });

  let extensionServer: Awaited<ReturnType<typeof runExtensionServer>> | undefined = undefined;
  if (server !== undefined) {
    extensionServer = await runExtensionServer(
      extensionServerEntryPath(unzippedExtensionPath, server.entry),
    );
    setExtensionServerPort(id, extensionServer.port);
  }

  return {
    descriptor: { id, name, version, frontendContent, port, serverPort: extensionServer?.port },
    stop: async (): Promise<void> => {
      if (extensionServer !== undefined) {
        killChild(extensionServer.child);
      }
      await killExtensionBack(projectFolderPath, port);
    },
  };
}

export default defineTypedEventHandler(
  schemas.api.local.extensions.run,
  async ({ projectFolderPath, projectName }) => {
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
