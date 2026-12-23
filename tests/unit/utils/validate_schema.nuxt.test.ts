// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { validateSchema } from "@ogw_shared/utils/validate_schema";

// CONSTANTS
const MIN_0 = 0;
const MAX_10 = 10;
const VAL_5 = 5;
const TIMEOUT_MS = 5000;

describe("validate schema", () => {
  const schema = {
    $id: "/test",
    type: "object",
    methods: ["POST"],
    properties: {
      var_1: { type: "string" },
      var_2: { type: "integer", minimum: MIN_0, maximum: MAX_10 },
    },
    required: ["var_1", "var_2"],
    additionalProperties: false,
  };

  test(
    "ajv wrong params",
    () => {
      const params = {};
      const { valid, error } = validateSchema(schema, params);

      expect(valid).toBe(false);
      expect(error).toBe("data must have required property 'var_1'");
    },
    TIMEOUT_MS,
  );

  test(
    "good params",
    () => {
      const params = { var_1: "test", var_2: VAL_5 };
      const { valid, error } = validateSchema(schema, params);

      expect(valid).toBe(true);
      expect(error).toBe("No errors");
    },
    TIMEOUT_MS,
  );

  test(
    "multipart body is not validated against params schema",
    () => {
      const params = new FormData();
      params.append("file", new Blob(["content"]), "project.vease");
      const { valid, error } = validateSchema(schema, params);

      expect(valid).toBe(true);
      expect(error).toBe("No errors");
    },
    TIMEOUT_MS,
  );

  test(
    "response schema is ignored for params",
    () => {
      const schema_with_response = {
        ...schema,
        response: {
          type: "object",
          properties: { result: { type: "string" } },
          required: ["result"],
        },
      };
      const params = { var_1: "test", var_2: VAL_5 };
      const { valid, error } = validateSchema(schema_with_response, params);

      expect(valid).toBe(true);
      expect(error).toBe("No errors");
    },
    TIMEOUT_MS,
  );

  test(
    "compiles a schema once",
    () => {
      let reads = 0;
      const counted_schema = {
        $id: "/test/counted",
        type: "object",
        get properties(): { var_1: { type: string } } {
          reads += 1;
          return { var_1: { type: "string" } };
        },
        required: ["var_1"],
      };
      const first = validateSchema(counted_schema, { var_1: "test" });
      const reads_after_first_call = reads;
      const second = validateSchema(counted_schema, {});

      expect(first.valid).toBe(true);
      expect(second.valid).toBe(false);
      expect(reads_after_first_call).toBeGreaterThan(0);
      expect(reads).toBe(reads_after_first_call);
    },
    TIMEOUT_MS,
  );

  test(
    "schemas sharing an $id are validated separately",
    () => {
      const first_schema = { $id: "/test/shared", type: "object", required: ["var_1"] };
      const second_schema = { $id: "/test/shared", type: "object", required: ["var_2"] };
      const params = { var_1: "test" };

      expect(validateSchema(first_schema, params).valid).toBe(true);
      expect(validateSchema(second_schema, params).valid).toBe(false);
    },
    TIMEOUT_MS,
  );

  test(
    "a malformed schema fails on every call",
    () => {
      const malformed_schema = { $id: "/test/malformed", type: "object", minProperties: -1 };

      expect(() => validateSchema(malformed_schema, {})).toThrow("schema is invalid");
      expect(() => validateSchema(malformed_schema, {})).toThrow("schema is invalid");
    },
    TIMEOUT_MS,
  );
});
