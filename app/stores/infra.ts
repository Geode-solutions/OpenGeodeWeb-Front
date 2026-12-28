import type { FilePath, Url } from "@ogw_front/types/files";
import { type MicroserviceStatus, Status } from "@ogw_front/utils/status";
import type { AuthToken } from "@ogw_front/types/server";
import type { MicroserviceId } from "@ogw_front/types/identifiers";

const LOCALHOST = "localhost";
const IPV4_LOOPBACK = "127.0.0.1";

// What a microservice is launched with: the project folder it works in
interface LaunchArgs {
  projectFolderPath: FilePath;
}

interface Microservice {
  $id: MicroserviceId;
  status?: MicroserviceStatus;
  is_busy?: boolean;
  // `authToken` is the user's Firebase ID token, sent to the app server that spawns the process
  launch?: (params: LaunchArgs, authToken?: AuthToken) => Promise<unknown>;
  connect: () => void | Promise<void>;
}

export const useInfraStore = defineStore(
  "infra",
  // oxlint-disable-next-line max-lines-per-function
  () => {
    const app_mode = ref(useRuntimeConfig().public.MODE);
    // Set by the backend lifecycle (utils/backend_lifecycle.ts), which creates the backend
    const status = ref(Status.NOT_CREATED);
    const microservices = ref<Microservice[]>([]);
    const domain_name = ref(globalThis.location.hostname);
    // The secret the microservices of this app instance require, given by whoever started them
    const microservices_token = ref<string | undefined>(undefined);

    const microservices_connected = computed(() =>
      microservices.value.every((store: Microservice) => store.status === Status.CONNECTED),
    );
    const microservices_busy = computed(() =>
      microservices.value.some((store: Microservice) => store.is_busy === true),
    );
    // The local Flask microservices (Werkzeug) only listen on IPv4. With "localhost", browsers try ::1 first.
    // Windows is slow to refuse it: every request to them would pay that delay.
    // The page host stays in domain_name: the app store must remain same-origin (its API has no CORS).
    const microservice_domain_name = computed(() =>
      domain_name.value === LOCALHOST ? IPV4_LOOPBACK : domain_name.value,
    );

    function register_microservice(store: Microservice): void {
      const store_name = store.$id;
      if (!microservices.value.some((microservice) => microservice.$id === store_name)) {
        microservices.value.push(store);
      }
    }

    function unregister_microservice(microserviceId: MicroserviceId): void {
      microservices.value = microservices.value.filter(
        (microservice) => microservice.$id !== microserviceId,
      );
    }

    async function create_connection(): Promise<void> {
      await Promise.all(
        microservices.value.map(async (store: Microservice) => {
          await store.connect();
        }),
      );
    }

    function set_status(value: MicroserviceStatus): void {
      status.value = value;
    }

    function set_domain_name(value: Url): void {
      domain_name.value = value;
    }

    function set_microservices_token(token: string | undefined): void {
      microservices_token.value = token;
    }

    return {
      app_mode,
      status,
      microservices,
      domain_name,
      microservices_connected,
      microservices_busy,
      microservice_domain_name,
      microservices_token,
      register_microservice,
      unregister_microservice,
      set_status,
      set_domain_name,
      set_microservices_token,
      create_connection,
    };
  },
  {
    share: {
      omit: ["microservices", "microservices_token"],
    },
  },
);

export type { LaunchArgs, Microservice };
