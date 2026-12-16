// Global imports

// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import opengeodeweb_viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { Status } from "@ogw_front/utils/status";
import { setupActivePinia } from "@ogw_tests/utils";
import { useIntegrationMicroservices } from "@ogw_tests/integration/setup";
import { useViewerStore } from "@ogw_front/stores/viewer";

const CONNECT_TIMEOUT = 25_000;

describe("viewer Store", () => {
  beforeAll(() => {
    setupActivePinia();
    useIntegrationMicroservices();
  });

  describe("actions", () => {
    describe("ws_connect", () => {
      test(
        "ws_connect",
        async () => {
          const viewerStore = useViewerStore();
          await viewerStore.ws_connect();

          expect(viewerStore.status).toBe(Status.CONNECTED);
        },
        CONNECT_TIMEOUT,
      );
    });

    describe("connect", () => {
      test(
        "connect",
        async () => {
          const viewerStore = useViewerStore();
          await viewerStore.connect();

          expect(viewerStore.status).toBe(Status.CONNECTED);
        },
        CONNECT_TIMEOUT,
      );
    });

    describe("request", () => {
      test(
        "request",
        async () => {
          const schema = opengeodeweb_viewer_schemas.opengeodeweb_viewer.viewer.render;
          const viewerStore = useViewerStore();
          const timeout = 1;
          const params = { viewer_id: "viewer_1" };

          await expect(viewerStore.request({ schema, params, timeout })).rejects.toThrow(
            `${schema.$id}: Timed out after ${timeout}ms`,
          );
        },
        CONNECT_TIMEOUT,
      );
    });
  });
});
