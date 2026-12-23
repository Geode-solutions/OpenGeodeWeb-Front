// Third party imports
import { describe, expect, test, vi } from "vitest";
import { TimeoutError } from "p-timeout";
import { createError } from "h3";

// Local imports
import { isHttpErrorStatus, toErrorResponse } from "@ogw_shared/utils/error_response";
import { fetchErrorOf } from "@ogw_tests/unit/helpers/fetch_error";

vi.setConfig({ testTimeout: 5000 });

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;
const WSLINK_EXCEPTION = -32_603;
const UNKNOWN_CODE = 0;
const description = "No BRep object found in model.og_brep";

describe("isHttpErrorStatus()", () => {
  test.each([
    { code: WSLINK_EXCEPTION, expected: false },
    { code: UNKNOWN_CODE, expected: false },
    { code: 399, expected: false },
    { code: 400, expected: true },
    { code: 599, expected: true },
    { code: 600, expected: false },
  ])("$code: $expected", ({ code, expected }) => {
    expect(isHttpErrorStatus(code)).toBe(expected);
  });
});

describe("toErrorResponse()", () => {
  test("ofetch response with an ErrorResponse body", () => {
    const response = {
      status: BAD_REQUEST,
      statusText: "BAD REQUEST",
      _data: { code: BAD_REQUEST, name: "Bad Request", description },
    };

    expect(toErrorResponse(response)).toStrictEqual({
      code: BAD_REQUEST,
      name: "Bad Request",
      description,
    });
  });

  test("ofetch response without a body", () => {
    expect(toErrorResponse({ status: BAD_REQUEST, statusText: "BAD REQUEST" })).toStrictEqual({
      code: BAD_REQUEST,
      name: "BAD REQUEST",
      description: "An unexpected error occurred",
    });
  });

  test("wslink exception", () => {
    const error = {
      code: WSLINK_EXCEPTION,
      message: "Exception raised",
      data: {
        method: "opengeodeweb_viewer.model.register",
        exception: `ValueError('${description}')`,
        trace: "Traceback (most recent call last): ...",
      },
    };

    expect(toErrorResponse(error)).toStrictEqual({
      code: WSLINK_EXCEPTION,
      name: "ValueError",
      description,
    });
  });

  test("wslink error without exception", () => {
    const error = { code: WSLINK_EXCEPTION, message: "Unregistered method called" };

    expect(toErrorResponse(error)).toStrictEqual({
      code: WSLINK_EXCEPTION,
      name: "Error",
      description: "Unregistered method called",
    });
  });

  test("thrown Error", () => {
    expect(toErrorResponse(new TimeoutError("/test: Timed out after 10ms"))).toStrictEqual({
      code: UNKNOWN_CODE,
      name: "TimeoutError",
      description: "/test: Timed out after 10ms",
    });
  });

  test("unknown value", () => {
    expect(toErrorResponse(undefined)).toStrictEqual({
      code: UNKNOWN_CODE,
      name: "Error",
      description: "An unexpected error occurred",
    });
  });

  test("fetch error of a microservice", async () => {
    const body = { code: BAD_REQUEST, name: "Bad Request", description };
    const error = await fetchErrorOf(
      Response.json(body, { status: BAD_REQUEST, statusText: "BAD REQUEST" }),
    );

    expect(toErrorResponse(error)).toStrictEqual(body);
  });

  test("the HTTP status prevails over the code of the body", async () => {
    const body = { code: BAD_REQUEST, name: "Bad Request", description };
    const error = await fetchErrorOf(Response.json(body, { status: BAD_GATEWAY }));

    expect(toErrorResponse(error).code).toBe(BAD_GATEWAY);
  });

  test("fetch error whose body is not JSON", async () => {
    const error = await fetchErrorOf(
      new Response("<html>502 Bad Gateway</html>", {
        status: BAD_GATEWAY,
        statusText: "Bad Gateway",
        headers: { "content-type": "text/html" },
      }),
    );

    expect(toErrorResponse(error)).toStrictEqual({
      code: BAD_GATEWAY,
      name: "Bad Gateway",
      description: '[POST] "http://localhost:5000/save_viewable_file": 502 Bad Gateway',
    });
  });

  test("fetch error without a response", async () => {
    const error = await fetchErrorOf(new TypeError("fetch failed"));

    expect(toErrorResponse(error)).toStrictEqual({
      code: UNKNOWN_CODE,
      name: "FetchError",
      description: '[POST] "http://localhost:5000/save_viewable_file": <no response> fetch failed',
    });
  });

  test("thrown Error with only an ErrorResponse as data", () => {
    const data = { code: BAD_REQUEST, name: "Bad Request", description };
    const error = Object.assign(new Error("Request failed"), { data });

    expect(toErrorResponse(error)).toStrictEqual(data);
  });

  test("h3 error", () => {
    const error = createError({
      statusCode: NOT_FOUND,
      statusMessage: "Not Found",
      message: "missing",
    });

    expect(toErrorResponse(error)).toStrictEqual({
      code: NOT_FOUND,
      name: "Not Found",
      description: "missing",
    });
  });

  test.each([
    {
      title: "quotes and a newline",
      exception: String.raw`ValueError('can\'t read "a"\nline 2')`,
      expected: 'can\'t read "a"\nline 2',
    },
    {
      title: "an escaped backslash before a letter",
      exception: String.raw`ValueError('Cannot open C:\\new\\table.og_brep')`,
      expected: String.raw`Cannot open C:\new\table.og_brep`,
    },
  ])("wslink exception with $title", ({ exception, expected }) => {
    const error = { code: WSLINK_EXCEPTION, message: "Exception raised", data: { exception } };

    expect(toErrorResponse(error)).toStrictEqual({
      code: WSLINK_EXCEPTION,
      name: "ValueError",
      description: expected,
    });
  });

  test("wslink exception with an empty message", () => {
    const error = {
      code: WSLINK_EXCEPTION,
      message: "Exception raised",
      data: { exception: "ValueError('')" },
    };

    expect(toErrorResponse(error).description).toBe("Exception raised");
  });
});
