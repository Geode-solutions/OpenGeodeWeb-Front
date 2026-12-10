// Third party imports
import { type H3Event, readRawBody } from "h3";

function assertIsTestResponse(value: unknown): asserts value is { test: string } {
  const is_test_response =
    typeof value === "object" &&
    value !== null &&
    "test" in value &&
    typeof value.test === "string";
  if (!is_test_response) {
    throw new Error("Response does not have the expected shape");
  }
}

function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

// The body can be a Blob of another realm (Node's or the test window's): `instanceof Blob` fails on it, so it
// Is recognized by what the test uses
function isBlob(value: unknown): value is Blob {
  return (
    typeof value === "object" &&
    value !== null &&
    "size" in value &&
    typeof value.size === "number" &&
    "text" in value &&
    typeof value.text === "function"
  );
}

function describeBody(body: unknown): string {
  if (typeof body !== "object" || body === null) {
    return typeof body;
  }
  return Object.prototype.toString.call(body);
}

// The mock request keeps the body as fetch got it: a Blob, which H3's readRawBody() can't convert (it only
// Handles Buffer, stream, FormData and plain object shapes), else one of these
async function mockRequestBodyText(event: H3Event): Promise<string> {
  const request: unknown = event.node.req;
  const body: unknown =
    typeof request === "object" && request !== null && "body" in request ? request.body : undefined;
  if (isBlob(body)) {
    const text = await body.text();
    return text;
  }
  const rawBody = await readRawBody(event, "utf8");
  if (rawBody === undefined) {
    throw new Error(`Mock request body could not be read (${describeBody(body)})`);
  }
  return rawBody;
}

export { assertIsTestResponse, describeBody, isBlob, mockRequestBodyText, queryString };
