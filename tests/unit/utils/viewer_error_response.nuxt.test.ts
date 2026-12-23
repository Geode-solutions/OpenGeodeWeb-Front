// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { toErrorResponse } from "@ogw_shared/utils/error_response";

vi.setConfig({ testTimeout: 5000 });

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const CONFLICT = 409;
const WSLINK_EXCEPTION = -32_603;

// The exceptions are the output of repr() in Python
describe("toErrorResponse() of a viewer exception", () => {
  test.each([
    {
      title: "a code, a name and a description",
      exception: `ValueError({'code': 404, 'name': 'Not found', 'description': 'Data X is not in viewer_1'})`,
      expected: { code: NOT_FOUND, name: "Not found", description: "Data X is not in viewer_1" },
    },
    {
      title: "a route, and an apostrophe in the description",
      exception: `ValueError({'code': 400, 'route': 'opengeodeweb_viewer.viewer.render', 'name': 'Bad request', 'description': "'id' is a required property"})`,
      expected: {
        code: BAD_REQUEST,
        name: "Bad request",
        description: "'id' is a required property",
      },
    },
    {
      title: "both kinds of quotes and a newline in the description",
      exception: String.raw`ValueError({'code': 400, 'name': 'Bad request', 'description': 'can\'t read "a"\nline 2'})`,
      expected: {
        code: BAD_REQUEST,
        name: "Bad request",
        description: 'can\'t read "a"\nline 2',
      },
    },
    {
      title: "a description looking like a dict",
      exception: String.raw`ValueError({'code': 400, 'name': 'Bad request', 'description': '{\'name\': \'x\', \'code\': 1}, "y"} is not valid'})`,
      expected: {
        code: BAD_REQUEST,
        name: "Bad request",
        description: `{'name': 'x', 'code': 1}, "y"} is not valid`,
      },
    },
    {
      title: "a description ending with a backslash",
      exception: String.raw`ValueError({'code': 400, 'name': 'Bad request', 'description': 'C:\\new\\'})`,
      expected: { code: BAD_REQUEST, name: "Bad request", description: "C:\\new\\" },
    },
    {
      title: "its keys in another order",
      exception: `ValueError({'description': 'Viewer viewer_1 already exists', 'name': 'Conflict', 'code': 409})`,
      expected: { code: CONFLICT, name: "Conflict", description: "Viewer viewer_1 already exists" },
    },
  ])("wslink exception holding a dict with $title", ({ exception, expected }) => {
    const error = { code: WSLINK_EXCEPTION, message: "Exception raised", data: { exception } };

    expect(toErrorResponse(error)).toStrictEqual(expected);
  });

  test.each([
    { title: "no description", args: `{'code': 404, 'name': 'Not found'}` },
    {
      title: "a string code",
      args: `{'code': '404', 'name': 'Not found', 'description': 'missing'}`,
    },
    {
      title: "a boolean code",
      args: `{'code': True, 'name': 'Not found', 'description': 'missing'}`,
    },
    {
      title: "a decimal code",
      args: `{'code': 4.5, 'name': 'Not found', 'description': 'missing'}`,
    },
    { title: "a None name", args: `{'code': 404, 'name': None, 'description': 'missing'}` },
    {
      title: "a second argument",
      args: `{'code': 404, 'name': 'Not found', 'description': 'missing'}, 'more'`,
    },
    {
      title: "a missing brace",
      args: `{'code': 404, 'name': 'Not found', 'description': 'missing'`,
    },
  ])("wslink exception holding a dict with $title is left as is", ({ args }) => {
    const error = {
      code: WSLINK_EXCEPTION,
      message: "Exception raised",
      data: { exception: `ValueError(${args})` },
    };

    expect(toErrorResponse(error)).toStrictEqual({
      code: WSLINK_EXCEPTION,
      name: "ValueError",
      description: args,
    });
  });

  test.each([
    { exception: "KeyError('12dcc3b4')", name: "KeyError", expected: "KeyError: 12dcc3b4" },
    { exception: "KeyError(12)", name: "KeyError", expected: "KeyError: 12" },
    { exception: `KeyError("it's")`, name: "KeyError", expected: "KeyError: it's" },
    { exception: "KeyError()", name: "KeyError", expected: "Exception raised" },
    { exception: "IndexError('12dcc3b4')", name: "IndexError", expected: "12dcc3b4" },
  ])("wslink exception $exception", ({ exception, name, expected }) => {
    const error = { code: WSLINK_EXCEPTION, message: "Exception raised", data: { exception } };

    expect(toErrorResponse(error)).toStrictEqual({
      code: WSLINK_EXCEPTION,
      name,
      description: expected,
    });
  });
});
