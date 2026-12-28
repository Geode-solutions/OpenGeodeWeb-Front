import type { ComputedRef, MaybeRefOrGetter, Ref } from "vue";
import {
  type HttpJsonRpcSchema,
  type Microservice,
  type RequestFeedbackOptions,
  api_fetch,
} from "@ogw_internal/utils/api_fetch";
import type {
  JsonRpcSchema,
  MicroserviceVersionSchema,
  ParamsOf,
  RequestHandlers,
  ResponseOf,
} from "@ogw_shared/utils/types.js";
import type { Count } from "@ogw_front/types/ui";
import type { PackageVersion } from "@ogw_front/types/server";
import type { StoreId } from "@ogw_front/types/identifiers";
import type { Url } from "@ogw_front/types/files";
import { upload_file } from "@ogw_internal/utils/upload_file.js";

// The pieces every microservice store is made of: a busy counter, an HTTP transport,
// A ping loop and a version. Each store composes the ones it needs.

const MILLISECONDS_IN_SECOND = 1000;
const DEFAULT_PING_INTERVAL_SECONDS = 10;
const DEFAULT_VERSION = "0.0.0";

interface RequestCounter {
  request_counter: Ref<Count>;
  is_busy: ComputedRef<boolean>;
  start_request: () => void;
  stop_request: () => void;
}

type HttpRequestCallbacks<Response> = RequestHandlers<Response> & Readonly<RequestFeedbackOptions>;

interface HttpRequestArgs<Schema extends JsonRpcSchema> {
  schema: Schema;
  params?: ParamsOf<Schema>;
  headers?: Record<string, string>;
  log_success?: boolean;
}

type HttpRequest = <Schema extends JsonRpcSchema>(
  args: HttpRequestArgs<Schema>,
  callbacks?: HttpRequestCallbacks<ResponseOf<Schema>>,
) => Promise<ResponseOf<Schema>>;

interface HttpUploadArgs {
  schema: JsonRpcSchema;
  file: File;
  params?: Record<string, string>;
}

// What a transport needs of the counter: it only reports when a request starts and stops
type RequestTracker = Pick<RequestCounter, "start_request" | "stop_request">;

// A transport sends the instance token only when its microservice checks it and opts in. A getter is
// Evaluated at each request, for a microservice that checks it in some modes only
interface HttpTransportOptions {
  instance_token?: MaybeRefOrGetter<boolean>;
}

interface HttpTransport {
  request: HttpRequest;
  upload: (args: HttpUploadArgs, callbacks?: RequestHandlers) => Promise<unknown>;
}

// What a microservice answers when asked for its version
interface MicroserviceVersionResponse {
  microservice_version: PackageVersion;
}

type VersionRequest = (
  args: { schema: MicroserviceVersionSchema },
  callbacks: RequestHandlers<MicroserviceVersionResponse>,
) => Promise<MicroserviceVersionResponse>;

// HTTP schemas ("front"/"back"/"cloud") always carry `methods`; the shared JsonRpcSchema
// Type keeps it optional because websocket ("viewer") schemas have `rpc` instead.
function asHttpSchema(schema: JsonRpcSchema): HttpJsonRpcSchema {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see comment above.
  return schema as HttpJsonRpcSchema;
}

function useRequestCounter(): RequestCounter {
  const request_counter = ref(0);
  const is_busy = computed(() => request_counter.value > 0);

  function start_request(): void {
    request_counter.value += 1;
  }

  function stop_request(): void {
    request_counter.value -= 1;
  }

  return { request_counter, is_busy, start_request, stop_request };
}

// `base_url` is read on each request: pass the store's ref, not a copy of its value
function useHttpTransport(
  id: StoreId,
  base_url: MaybeRefOrGetter<Url>,
  { start_request, stop_request }: RequestTracker,
  { instance_token = false }: HttpTransportOptions = {},
): HttpTransport {
  function microservice(): Microservice {
    return {
      $id: id,
      base_url: toValue(base_url),
      start_request,
      stop_request,
      instance_token: toValue(instance_token),
    };
  }

  async function request<Schema extends JsonRpcSchema>(
    { schema, params, headers = {}, log_success }: HttpRequestArgs<Schema>,
    callbacks: HttpRequestCallbacks<ResponseOf<Schema>> = {},
  ): Promise<ResponseOf<Schema>> {
    const { response_function } = callbacks;
    const result = await api_fetch(
      microservice(),
      {
        schema: asHttpSchema(schema),
        params: params ?? {},
        headers,
        ...(log_success !== undefined && { log_success }),
      },
      {
        ...callbacks,
        response_function: async (response: unknown) => {
          if (response_function) {
            // The microservices validate their responses against the schema `response` the
            // Typed schemas are generated from: this is the trusted API boundary.
            // oxlint-disable-next-line typescript/no-unsafe-type-assertion
            await response_function(response as ResponseOf<Schema>);
          }
        },
      },
    );
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- same trusted boundary as above.
    return result as ResponseOf<Schema>;
  }

  async function upload(
    { schema, file, params }: HttpUploadArgs,
    callbacks: RequestHandlers = {},
  ): Promise<unknown> {
    const result = await upload_file(
      microservice(),
      { schema: asHttpSchema(schema), file, params },
      callbacks,
    );
    return result;
  }

  return { request, upload };
}

// Calling start again restarts the loop: there is never more than one timer
function usePing(
  ping: () => Promise<unknown>,
  interval_milliseconds = DEFAULT_PING_INTERVAL_SECONDS * MILLISECONDS_IN_SECOND,
): { start_ping: () => void; stop_ping: () => void } {
  let timer: ReturnType<typeof setInterval> | undefined = undefined;

  function stop_ping(): void {
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  }

  function start_ping(): void {
    stop_ping();
    void ping();
    timer = setInterval(() => {
      void ping();
    }, interval_milliseconds);
  }

  return { start_ping, stop_ping };
}

function useMicroserviceVersion(request: VersionRequest): {
  version: Ref<PackageVersion>;
  get_version: (
    schema: MicroserviceVersionSchema | undefined,
  ) => Promise<MicroserviceVersionResponse | undefined>;
} {
  const version = ref(DEFAULT_VERSION);

  async function get_version(
    schema: MicroserviceVersionSchema | undefined,
  ): Promise<MicroserviceVersionResponse | undefined> {
    if (!schema) {
      return undefined;
    }
    const result = await request(
      { schema },
      {
        response_function: ({ microservice_version }) => {
          version.value = microservice_version;
        },
      },
    );
    return result;
  }

  return { version, get_version };
}

export { useHttpTransport, useMicroserviceVersion, usePing, useRequestCounter };
export type {
  HttpRequest,
  HttpRequestCallbacks,
  HttpTransport,
  HttpTransportOptions,
  RequestCounter,
  RequestTracker,
};
