import type { ErrorResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

const UNKNOWN_CODE = 0;
const DEFAULT_NAME = "Error";
const DEFAULT_DESCRIPTION = "An unexpected error occurred";

// Wslink sends a Python exception as its repr, e.g. ValueError('No BRep object found')
const PYTHON_REPR = /^(?<name>[A-Za-z_][\w.]*)\((?<args>.*)\)$/su;
const QUOTED_STRING = /^(?<quote>['"])(?<content>.*)\k<quote>$/su;
const PYTHON_ESCAPE = /\\(?<escaped>[\\'"nrt])/gu;
const CONTROL_CHARACTERS = new Map([
  ["n", "\n"],
  ["r", "\r"],
  ["t", "\t"],
]);

// A field of an error response, by its name
type FieldName = string;

type Fields = Record<FieldName, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === "object" && value !== null;
}

function stringField(record: Fields, key: FieldName): string | undefined {
  const value = record[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

function numberField(record: Fields, key: FieldName): number | undefined {
  const value = record[key];
  return typeof value === "number" ? value : undefined;
}

// A single pass, so that an escaped backslash followed by a letter is not read as a control character
function unescapePython(content: string): string {
  return content.replaceAll(
    PYTHON_ESCAPE,
    (_match, escaped: string) => CONTROL_CHARACTERS.get(escaped) ?? escaped,
  );
}

function parsePythonException(repr: string | undefined): Fields {
  if (repr === undefined) {
    return {};
  }
  const match = PYTHON_REPR.exec(repr.trim());
  if (!match?.groups) {
    return { description: repr };
  }
  const { name } = match.groups;
  const args = match.groups.args?.trim() ?? "";
  const content = QUOTED_STRING.exec(args)?.groups?.content;
  if (content === undefined) {
    return { name, description: args };
  }
  return { name, description: unescapePython(content) };
}

// The body of a failed microservice response, kept by ofetch in the `_data` of the response, or in the `data` of an error
function microserviceBody(error: Fields, response: Fields): Fields | undefined {
  if (isRecord(response._data)) {
    return response._data;
  }
  // The `data` of a wslink error is not a body: it has no description
  if (isRecord(error.data) && stringField(error.data, "description") !== undefined) {
    return error.data;
  }
  return undefined;
}

function firstString(...candidates: [record: Fields, key: FieldName][]): string | undefined {
  for (const [record, key] of candidates) {
    const value = stringField(record, key);
    if (value !== undefined) {
      return value;
    }
  }
  return undefined;
}

/*
 * Turn whatever a microservice call failed with into one { code, name, description }:
 * - an ofetch response, whose parsed body (`_data`) is an ErrorResponse (Flask back, Nuxt server routes)
 * - an ofetch FetchError, which holds this response
 * - an ErrorResponse body itself, or an Error with this body as its `data`
 * - an h3 error { statusCode, statusMessage, message }
 * - a wslink error { code, message, data: { exception, trace } } (viewer)
 * - any thrown Error (network failure, timeout...)
 * The code is 0 when unknown, and negative for a wslink error: it is not always an HTTP status.
 */
function toErrorResponse(value: unknown): ErrorResponse {
  if (!isRecord(value)) {
    return {
      code: UNKNOWN_CODE,
      name: DEFAULT_NAME,
      description: typeof value === "string" && value !== "" ? value : DEFAULT_DESCRIPTION,
    };
  }
  const response = isRecord(value.response) ? value.response : value;
  const body = microserviceBody(value, response) ?? value;
  let exception: Fields = {};
  if (isRecord(body.data)) {
    exception = parsePythonException(stringField(body.data, "exception"));
  }
  return {
    code:
      numberField(response, "status") ??
      numberField(body, "code") ??
      numberField(value, "statusCode") ??
      UNKNOWN_CODE,
    name:
      firstString(
        [exception, "name"],
        // Before the name, which is only the class of a thrown Error
        [body, "statusMessage"],
        [body, "name"],
        [response, "statusText"],
        [value, "name"],
      ) ?? DEFAULT_NAME,
    description:
      firstString(
        [body, "description"],
        [exception, "description"],
        [body, "message"],
        [value, "message"],
      ) ?? DEFAULT_DESCRIPTION,
  };
}

export { toErrorResponse };
