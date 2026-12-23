// oxlint-disable max-lines -- one file for every case of the two handler wrappers
// Third party imports
import { describe, expect, test } from "vitest";
import { createError } from "h3";

// Local imports
import {
  defineRawEventHandler,
  defineTypedEventHandler,
} from "@geode/opengeodeweb-front/server/utils/typed_handler.ts";
import type { JsonRpcSchema } from "@ogw_shared/utils/types.js";
import type { TypedSchema } from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import { fetchErrorOf } from "@ogw_tests/unit/helpers/fetch_error";
import { post } from "@ogw_tests/unit/helpers/typed_handler";

const SUCCESS = 200;
const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const INTERNAL_SERVER_ERROR = 500;
const WSLINK_EXCEPTION = -32_603;
const TIMEOUT_MS = 5000;

const typedSchema: JsonRpcSchema & TypedSchema<{ name: string }, { greeting: string }> = {
  $id: "api/test/echo",
  route: "/echo",
  methods: ["POST"],
  type: "object",
  properties: { name: { type: "string" } },
  required: ["name"],
  additionalProperties: false,
  response: {
    type: "object",
    properties: { greeting: { type: "string" } },
    required: ["greeting"],
    additionalProperties: false,
  },
};

async function postFailingWith(error: unknown): Promise<Response> {
  const handler = defineTypedEventHandler(typedSchema, () => {
    throw error;
  });
  const response = await post(handler, { name: "Geode" });
  return response;
}

describe("typed event handler", () => {
  test(
    "returns the typed response",
    async () => {
      const handler = defineTypedEventHandler(typedSchema, ({ name }) => ({
        greeting: `Hello ${name}`,
      }));
      const response = await post(handler, { name: "Geode" });

      expect(response.status).toBe(SUCCESS);
      await expect(response.json()).resolves.toStrictEqual({ greeting: "Hello Geode" });
    },
    TIMEOUT_MS,
  );

  test(
    "rejects params not matching the schema with an ErrorResponse",
    async () => {
      const handler = defineTypedEventHandler(typedSchema, ({ name }) => ({ greeting: name }));
      const response = await post(handler, { wrong: "key" });

      expect(response.status).toBe(BAD_REQUEST);
      await expect(response.json()).resolves.toMatchObject({
        code: BAD_REQUEST,
        name: "Bad Request",
      });
    },
    TIMEOUT_MS,
  );

  test(
    "sends thrown errors as an ErrorResponse",
    async () => {
      const handler = defineTypedEventHandler(typedSchema, () => {
        throw createError({
          statusCode: NOT_FOUND,
          statusMessage: "Not Found",
          message: "missing",
        });
      });
      const response = await post(handler, { name: "Geode" });

      expect(response.status).toBe(NOT_FOUND);
      await expect(response.json()).resolves.toStrictEqual({
        code: NOT_FOUND,
        name: "Not Found",
        description: "missing",
      });
    },
    TIMEOUT_MS,
  );

  test(
    "fails a response not matching its schema outside production",
    async () => {
      const handler = defineTypedEventHandler(
        typedSchema,
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- deliberately wrong response
        () => ({ wrong: true }) as unknown as { greeting: string },
      );
      const response = await post(handler, { name: "Geode" });

      expect(response.status).toBe(INTERNAL_SERVER_ERROR);
    },
    TIMEOUT_MS,
  );

  test(
    "compiles the response schema once",
    async () => {
      let reads = 0;
      const counted_schema: typeof typedSchema = {
        ...typedSchema,
        response: {
          type: "object",
          get properties() {
            reads += 1;
            return { greeting: { type: "string" } };
          },
          required: ["greeting"],
          additionalProperties: false,
        },
      };
      const handler = defineTypedEventHandler(counted_schema, ({ name }) => ({ greeting: name }));
      const first = await post(handler, { name: "Geode" });
      const reads_after_first_call = reads;
      const second = await post(handler, { name: "Geode" });

      expect(first.status).toBe(SUCCESS);
      expect(second.status).toBe(SUCCESS);
      expect(reads_after_first_call).toBeGreaterThan(0);
      expect(reads).toBe(reads_after_first_call);
    },
    TIMEOUT_MS,
  );

  test(
    "fails a malformed response schema on every call",
    async () => {
      const malformed_schema: typeof typedSchema = {
        ...typedSchema,
        response: { type: "object", minProperties: -1 },
      };
      const handler = defineTypedEventHandler(malformed_schema, ({ name }) => ({ greeting: name }));
      const first = await post(handler, { name: "Geode" });
      const second = await post(handler, { name: "Geode" });
      const first_body: unknown = await first.json();

      expect(first.status).toBe(INTERNAL_SERVER_ERROR);
      expect(JSON.stringify(first_body)).toContain("schema is invalid");
      expect(second.status).toBe(INTERNAL_SERVER_ERROR);
      await expect(second.json()).resolves.toStrictEqual(first_body);
    },
    TIMEOUT_MS,
  );
});

describe("raw event handler", () => {
  test(
    "sends unexpected errors as a 500 ErrorResponse",
    async () => {
      const handler = defineRawEventHandler(typedSchema, () => {
        throw new Error("boom");
      });
      const response = await post(handler, {});

      expect(response.status).toBe(INTERNAL_SERVER_ERROR);
      await expect(response.json()).resolves.toStrictEqual({
        code: INTERNAL_SERVER_ERROR,
        name: "Internal Server Error",
        description: "boom",
      });
    },
    TIMEOUT_MS,
  );
});

describe("microservice error thrown by a handler", () => {
  test(
    "forwards the error of the back",
    async () => {
      const body = {
        code: BAD_REQUEST,
        name: "Bad Request",
        description: "Unsupported version 5, please upgrade OpenGeode",
      };
      const error = await fetchErrorOf(
        Response.json(body, { status: BAD_REQUEST, statusText: "BAD REQUEST" }),
      );
      const response = await postFailingWith(error);

      expect(response.status).toBe(BAD_REQUEST);
      await expect(response.json()).resolves.toStrictEqual(body);
    },
    TIMEOUT_MS,
  );

  test(
    "sends a 500 when the back is unreachable",
    async () => {
      const error = await fetchErrorOf(new TypeError("fetch failed"));
      const response = await postFailingWith(error);

      expect(response.status).toBe(INTERNAL_SERVER_ERROR);
      await expect(response.json()).resolves.toStrictEqual({
        code: INTERNAL_SERVER_ERROR,
        name: "Internal Server Error",
        description:
          '[POST] "http://localhost:5000/save_viewable_file": <no response> fetch failed',
      });
    },
    TIMEOUT_MS,
  );

  test(
    "sends a 500 with the Python message of a viewer error",
    async () => {
      const response = await postFailingWith({
        code: WSLINK_EXCEPTION,
        message: "Exception raised",
        data: { exception: "ValueError('No BRep object found')" },
      });

      expect(response.status).toBe(INTERNAL_SERVER_ERROR);
      await expect(response.json()).resolves.toStrictEqual({
        code: INTERNAL_SERVER_ERROR,
        name: "Internal Server Error",
        description: "No BRep object found",
      });
    },
    TIMEOUT_MS,
  );

  test(
    "forwards the code, name and description of a viewer error",
    async () => {
      const response = await postFailingWith({
        code: WSLINK_EXCEPTION,
        message: "Exception raised",
        data: {
          exception: `ValueError({'code': 404, 'name': 'Not found', 'description': 'Data X is not in viewer_1'})`,
        },
      });

      expect(response.status).toBe(NOT_FOUND);
      await expect(response.json()).resolves.toStrictEqual({
        code: NOT_FOUND,
        name: "Not found",
        description: "Data X is not in viewer_1",
      });
    },
    TIMEOUT_MS,
  );
});
