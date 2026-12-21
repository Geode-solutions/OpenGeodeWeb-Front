// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getRequestHeader } from "h3";
import { registerEndpoint } from "@nuxt/test-utils/runtime";

// Local imports
import { type HttpTransport, useHttpTransport } from "@ogw_internal/stores/microservice";
import { api_fetch } from "@ogw_internal/utils/api_fetch";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAPIStore } from "@ogw_front/stores/api";
import { useBackStore } from "@ogw_front/stores/back";
import { useInfraStore } from "@ogw_front/stores/infra";

// A microservice of the given store, answered by the endpoints registered in the test
function microservice(storeId: string): Parameters<typeof api_fetch>[0] {
  return {
    $id: storeId,
    base_url: "",
    start_request: vi.fn<() => void>(),
    stop_request: vi.fn<() => void>(),
  };
}

// The transport a store of the given id builds, answered by the endpoints registered in the test
function transport(
  storeId: string,
  options?: Parameters<typeof useHttpTransport>[3],
): HttpTransport {
  const tracker = { start_request: vi.fn<() => void>(), stop_request: vi.fn<() => void>() };
  return useHttpTransport(storeId, "", tracker, options);
}

describe("api_fetch() instance token", () => {
  const INSTANCE_TOKEN = "instance-token";
  const FIREBASE_AUTHORIZATION = "Bearer firebase-id-token";
  const schema = {
    $id: "/token_test",
    type: "object",
    methods: ["POST"],
    properties: {},
    additionalProperties: false,
  };

  // The Authorization header each request reached the endpoint with
  const receivedAuthorizations: (string | undefined)[] = [];

  beforeEach(() => {
    setupActivePinia();
    receivedAuthorizations.length = 0;
    registerEndpoint(schema.$id, {
      method: "POST",
      handler: (event) => {
        receivedAuthorizations.push(getRequestHeader(event, "authorization"));
        return {};
      },
    });
  });

  test("api_fetch sends the instance token to the back store and the microservices opting in", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    (useBackStore() as { base_url: string }).base_url = "";

    await useBackStore().request({ schema });
    await transport("extension_back", { instance_token: true }).request({ schema });
    await api_fetch({ ...microservice("extension_back"), instance_token: true }, { schema });

    expect(receivedAuthorizations).toStrictEqual([
      `Bearer ${INSTANCE_TOKEN}`,
      `Bearer ${INSTANCE_TOKEN}`,
      `Bearer ${INSTANCE_TOKEN}`,
    ]);
  });

  test("api_fetch does not send the instance token to the microservices not opting in", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    (useAPIStore() as { base_url: string }).base_url = "";

    await useAPIStore().request({ schema });
    await transport("app").request({ schema });
    await transport("made_up").request({ schema });
    await transport("made_up", { instance_token: false }).request({ schema });
    await api_fetch(microservice("back"), { schema });

    expect(receivedAuthorizations).toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("api_fetch keeps the Authorization header given by the caller", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    (useBackStore() as { base_url: string }).base_url = "";
    (useAPIStore() as { base_url: string }).base_url = "";
    const headers = { Authorization: FIREBASE_AUTHORIZATION };

    await useAPIStore().request({ schema, headers });
    await useBackStore().request({ schema, headers });
    await useBackStore().request({ schema, headers: { authorization: FIREBASE_AUTHORIZATION } });

    expect(receivedAuthorizations).toStrictEqual([
      FIREBASE_AUTHORIZATION,
      FIREBASE_AUTHORIZATION,
      FIREBASE_AUTHORIZATION,
    ]);
  });

  test("api_fetch sends no token before the instance token is known", async () => {
    (useBackStore() as { base_url: string }).base_url = "";

    await useBackStore().request({ schema });
    await transport("extension_back", { instance_token: true }).request({ schema });

    expect(receivedAuthorizations).toStrictEqual([undefined, undefined]);
  });

  test("api_fetch leaves the instance token out when the caller asks so", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);

    await api_fetch(
      { ...microservice("back"), instance_token: true },
      { schema, send_instance_token: false },
    );

    expect(receivedAuthorizations).toStrictEqual([undefined]);
  });
});
