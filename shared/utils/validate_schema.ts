import Ajv from "ajv";

import type { JsonRpcSchema } from "./types.js";

const EXTRA_KEYWORDS = ["methods", "route", "max_retry", "rpc", "response"];

// Shared, as Ajv keeps the compiled validator of each schema object. addUsedSchema: false allows different schemas with the same $id
const ajv = new Ajv({ addUsedSchema: false });
for (const keyword of EXTRA_KEYWORDS) {
  ajv.addKeyword(keyword);
}

// Ajv caches a schema before checking it: without eviction, a malformed one would not be checked again
function validateOrEvict(validator: Ajv, schema: object, data: unknown): boolean {
  try {
    return validator.validate(schema, data);
  } catch (error) {
    validator.removeSchema(schema);
    throw error;
  }
}

function validateSchema(schema: JsonRpcSchema, body: unknown): { valid: boolean; error: string } {
  // A multipart body carries files, not the JSON params the schema describes; the route validates it itself.
  if (body instanceof FormData) {
    return { valid: true, error: "No errors" };
  }
  const valid = validateOrEvict(ajv, schema, body);
  return { valid, error: ajv.errorsText() };
}

export { validateOrEvict, validateSchema };
