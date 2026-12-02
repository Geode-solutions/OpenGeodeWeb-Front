// Node imports

// Third party imports
import { defineNitroPlugin } from "nitropack/runtime";

// Local imports
import { killAllChildren } from "@geode/opengeodeweb-front/server/utils/child_registry.ts";

// Stop the microservices when Nitro closes (graceful shutdown on SIGINT/SIGTERM, dev server restart).
// In dev, every server-code edit reloads Nitro and closes it: the back and viewer of the open page are killed too,
// Which is better than leaking them (client-code edits go through Vite HMR and keep them).
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook("close", killAllChildren);
});
