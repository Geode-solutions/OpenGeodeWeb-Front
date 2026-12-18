import { type MicroserviceStatus, Status } from "@ogw_front/utils/status";
import type { MicroserviceId } from "@ogw_front/types/identifiers";
import { useActivityStore } from "@ogw_front/stores/activity";
import { useCloudStore } from "@ogw_front/stores/cloud";
import { useInfraStore } from "@ogw_front/stores/infra";

// Writes each microservice connection and disconnection to the activity panel
function watchMicroserviceConnections(): void {
  const infraStore = useInfraStore();
  const activityStore = useActivityStore();
  const known = new Map<MicroserviceId, MicroserviceStatus | undefined>();

  watch(
    () => infraStore.microservices.map((store) => [store.$id, store.status] as const),
    (statuses) => {
      for (const [source, status] of statuses) {
        const previous = known.get(source);
        known.set(source, status);
        if (status === previous) {
          continue;
        }
        if (status === Status.CONNECTED) {
          activityStore.log({ source, kind: "connection", route: "Connected", status: "info" });
        } else if (previous === Status.CONNECTED) {
          activityStore.log({
            source,
            kind: "connection",
            route: "Connection lost",
            status: "error",
          });
        }
      }
    },
    { immediate: true },
  );
}

// On cloud the app server launches no microservice: the url of the cloud service it reaches is its connection
function watchCloudConnection(): void {
  const cloudStore = useCloudStore();
  const infraStore = useInfraStore();
  const activityStore = useActivityStore();

  watch(
    () => cloudStore.status,
    (status) => {
      if (status === Status.CONNECTED) {
        activityStore.log({
          source: "app",
          kind: "connection",
          route: infraStore.domain_name,
          status: "info",
        });
      }
    },
  );
}

export { watchCloudConnection, watchMicroserviceConnections };
