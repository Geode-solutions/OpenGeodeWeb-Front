// Third party imports
import {
  type EventHandler,
  type H3Event,
  createError,
  defineEventHandler,
  getQuery,
  readBody,
  setResponseStatus,
} from "h3";
import Ajv from "ajv";
import { consola } from "consola";

// Local imports
import type {
  JsonRpcSchema,
  ParamsOf,
  ResponseOf,
} from "@geode/opengeodeweb-front/shared/utils/types.ts";
import {
  isHttpErrorStatus,
  toErrorResponse,
} from "@geode/opengeodeweb-front/shared/utils/error_response.ts";
import {
  validateOrEvict,
  validateSchema,
} from "@geode/opengeodeweb-front/shared/utils/validate_schema.ts";
import type { ErrorResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

const BAD_REQUEST = 400;
const INTERNAL_SERVER_ERROR = 500;

// Shared so each response schema is compiled once, see validate_schema.ts
const responseAjv = new Ajv({ addUsedSchema: false });

type RouteSchema = JsonRpcSchema & { readonly response?: object };

// Same body as the Flask microservices' errors, so the client reads every error the same way
function sendError(event: H3Event, schema: RouteSchema, error: unknown): ErrorResponse {
  consola.error(`[${schema.$id}]`, error);
  let errorResponse = toErrorResponse(error);
  // Not every error has an HTTP error status: none when the network failed, a negative code for a viewer error without its own
  if (!isHttpErrorStatus(errorResponse.code)) {
    errorResponse = {
      code: INTERNAL_SERVER_ERROR,
      name: "Internal Server Error",
      description: errorResponse.description,
    };
  }
  setResponseStatus(event, errorResponse.code, errorResponse.name);
  return errorResponse;
}

async function readParams(event: H3Event): Promise<unknown> {
  if (event.method === "GET" || event.method === "HEAD") {
    return getQuery(event);
  }
  const body: unknown = await readBody(event);
  return body ?? {};
}

function checkResponse(schema: RouteSchema, payload: unknown): void {
  if (process.env.NODE_ENV === "production" || schema.response === undefined) {
    return;
  }
  if (!validateOrEvict(responseAjv, schema.response, payload)) {
    throw new Error(
      `${schema.$id} response does not match its schema: ${responseAjv.errorsText()}`,
    );
  }
}

// Register a JSON route whose handler takes its typed params and returns its typed success response. Errors must be thrown (createError or any exception), they are sent as an ErrorResponse.
function defineTypedEventHandler<Schema extends RouteSchema>(
  schema: Schema,
  handler: (
    params: ParamsOf<Schema>,
    event: H3Event,
  ) => ResponseOf<Schema> | Promise<ResponseOf<Schema>>,
): EventHandler<Record<string, never>, Promise<ResponseOf<Schema> | ErrorResponse>> {
  return defineEventHandler(async (event) => {
    try {
      const params = await readParams(event);
      const { valid, error } = validateSchema(schema, params);
      if (!valid) {
        throw createError({
          statusCode: BAD_REQUEST,
          statusMessage: "Bad Request",
          message: error,
        });
      }
      // Validated against the schema the params type was generated from
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const response = await handler(params as ParamsOf<Schema>, event);
      checkResponse(schema, response);
      return response;
    } catch (error) {
      return sendError(event, schema, error);
    }
  });
}

// Register a route that cannot go through defineTypedEventHandler: non JSON request body (file upload) or non JSON response (stream). Errors are still sent as an ErrorResponse.
function defineRawEventHandler<Response>(
  schema: RouteSchema,
  handler: (event: H3Event) => Response | Promise<Response>,
): EventHandler<Record<string, never>, Promise<Response | ErrorResponse>> {
  return defineEventHandler(async (event) => {
    try {
      return await handler(event);
    } catch (error) {
      return sendError(event, schema, error);
    }
  });
}

export { defineRawEventHandler, defineTypedEventHandler };
