// Node imports

// Third party imports
import { defineNitroPlugin } from "nitropack/runtime";

// Local imports
import { killAllChildren } from "@geode/opengeodeweb-front/server/utils/child_registry.ts";

// Stop the microservices when Nitro closes (graceful shutdown on SIGINT/SIGTERM, dev server restart)
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook("close", killAllChildren);
});
