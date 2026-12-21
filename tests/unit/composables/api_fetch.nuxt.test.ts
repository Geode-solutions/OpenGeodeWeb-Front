// Not auto-fixable (eslint's sort-imports core rule has no autofixer) and this file's import order doesn't match its syntax-kind-then-alphabetical requirement - left as-is rather than manually reordered across the codebase for a purely cosmetic rule.
// oxlint-disable eslint/sort-imports
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
// Local imports
import { setupActivePinia, toHTTPMethod } from "@ogw_tests/utils";
import { registerEndpoint } from "@nuxt/test-utils/runtime";
import { getRequestHeader, setResponseStatus } from "h3";
import { api_fetch } from "@ogw_internal/utils/api_fetch";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useInfraStore } from "@ogw_front/stores/infra";

const FIRST_INDEX = 0;
const TIMEOUT = 5000;
const BAD_REQUEST = 400;

// A microservice of the given store, answered by the endpoints registered in the test
function microservice(storeId: string): Parameters<typeof api_fetch>[0] {
  return {
    $id: storeId,
    base_url: "",
    start_request: vi.fn<() => void>(),
    stop_request: vi.fn<() => void>(),
  };
}

describe("backStore.request()", () => {
  const schema = {
    $id: "/test",
    type: "object",
    methods: ["POST"],
    properties: {
      test: {
        type: "string",
      },
    },
    required: ["test"],
    additionalProperties: false,
  };

  // A fresh pinia per test: setup stores have no $reset
  beforeEach(() => {
    setupActivePinia();
    (useBackStore() as { base_url: string }).base_url = "";
  });

  test(
    "invalid schema",
    async () => {
      const invalid_schema = {
        $id: "/test",
        type: "object",
        methods: ["POST"],
        properties: {
          test: {
            type: "number",
          },
        },
        required: ["test"],
        additionalProperties: false,
      };
      const params = { test: "hello" };

      await expect(useBackStore().request({ schema: invalid_schema, params })).rejects.toThrow(
        "data/test must be number",
      );
    },
    TIMEOUT,
  );

  test(
    "invalid params",
    async () => {
      await expect(useBackStore().request({ schema })).rejects.toThrow(
        "data must have required property 'test'",
      );
    },
    TIMEOUT,
  );

  test(
    "request with callbacks",
    async () => {
      const params = { test: "hello" };
      let errorCalled = false;
      const callbacks = {
        request_error_function: (): void => {
          errorCalled = true;
        },
      };
      registerEndpoint(schema.$id, {
        method: toHTTPMethod(schema.methods[FIRST_INDEX]),
        handler: () => ({ result: "success" }),
      });
      await useBackStore().request({ schema, params }, callbacks);

      expect(errorCalled).toBe(false);
    },
    TIMEOUT,
  );

  test(
    "error response shows its description",
    async () => {
      const backStore = useBackStore();
      const feedbackStore = useFeedbackStore();
      const params = { test: "hello" };
      const description = "No BRep object found in model.og_brep";
      registerEndpoint(schema.$id, {
        method: toHTTPMethod(schema.methods[FIRST_INDEX]),
        handler: (event) => {
          setResponseStatus(event, BAD_REQUEST);
          return { code: BAD_REQUEST, name: "Bad Request", description };
        },
      });

      await expect(backStore.request({ schema, params })).rejects.toThrow(String(BAD_REQUEST));
      expect(feedbackStore.feedbacks).toHaveLength(1);
      expect(feedbackStore.feedbacks[FIRST_INDEX]).toMatchObject({
        type: "error",
        code: BAD_REQUEST,
        route: schema.$id,
        name: "Bad Request",
        description,
      });
      expect(backStore.request_counter).toBe(0);
    },
    TIMEOUT,
  );
});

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

  test("api_fetch sends the instance token to the back store", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    (useBackStore() as { base_url: string }).base_url = "";

    await useBackStore().request({ schema });
    await api_fetch(microservice("extension_back"), { schema });

    expect(receivedAuthorizations).toStrictEqual([
      `Bearer ${INSTANCE_TOKEN}`,
      `Bearer ${INSTANCE_TOKEN}`,
    ]);
  });

  test("api_fetch does not send the instance token to the app and api stores", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);

    await api_fetch(microservice("app"), { schema });
    await api_fetch(microservice("api"), { schema });
    await api_fetch(microservice("api"), {
      schema,
      headers: { Authorization: FIREBASE_AUTHORIZATION },
    });
    await api_fetch(microservice("back"), {
      schema,
      headers: { Authorization: FIREBASE_AUTHORIZATION },
    });

    expect(receivedAuthorizations).toStrictEqual([
      undefined,
      undefined,
      FIREBASE_AUTHORIZATION,
      FIREBASE_AUTHORIZATION,
    ]);
  });

  test("api_fetch sends no token before the instance token is known", async () => {
    await api_fetch(microservice("back"), { schema });

    expect(receivedAuthorizations).toStrictEqual([undefined]);
  });
});
