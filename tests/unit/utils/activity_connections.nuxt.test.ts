// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";

// Local imports
import {
  watchCloudConnection,
  watchMicroserviceConnections,
} from "@ogw_front/utils/activity_connections";
import { Status } from "@ogw_front/utils/status";
import { registerFakeMicroservice } from "@ogw_tests/unit/helpers/fake_microservice";
import { setupActivePinia } from "@ogw_tests/utils";
import { useActivityStore } from "@ogw_front/stores/activity";
import { useCloudStore } from "@ogw_front/stores/cloud";
import { useInfraStore } from "@ogw_front/stores/infra";

vi.setConfig({ testTimeout: 10_000 });

const FIRST_INDEX = 0;
const SECOND_INDEX = 1;

describe("watchMicroserviceConnections()", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("a microservice that never connected is not logged", async () => {
    registerFakeMicroservice();
    watchMicroserviceConnections();
    await nextTick();

    expect(useActivityStore().entries).toHaveLength(0);
  });

  test("connection and loss are logged", async () => {
    const microservice = registerFakeMicroservice();
    const activityStore = useActivityStore();
    watchMicroserviceConnections();
    microservice.status = Status.CONNECTED;
    await nextTick();
    microservice.status = Status.NOT_CONNECTED;
    await nextTick();

    expect(activityStore.entries).toHaveLength(2);
    expect(activityStore.entries[FIRST_INDEX]).toMatchObject({
      source: "back",
      kind: "connection",
      route: "Connected",
      status: "info",
    });
    expect(activityStore.entries[SECOND_INDEX]).toMatchObject({
      route: "Connection lost",
      status: "error",
    });
  });
});

describe("watchCloudConnection()", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("the cloud service url is logged as the app connection", async () => {
    const activityStore = useActivityStore();
    watchCloudConnection();
    useCloudStore().set_connected(true);
    useInfraStore().set_domain_name("test.com");
    await nextTick();

    expect(activityStore.entries).toHaveLength(1);
    expect(activityStore.entries[FIRST_INDEX]).toMatchObject({
      source: "app",
      kind: "connection",
      route: "test.com",
      status: "info",
    });
  });
});
