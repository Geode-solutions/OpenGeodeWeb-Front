// Third party imports
import { type H3Event, getQuery, getRequestHeader, setResponseStatus } from "h3";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { registerEndpoint } from "@nuxt/test-utils/runtime";
import schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import {
  assertIsTestResponse,
  mockRequestBodyText,
  queryString,
} from "@ogw_tests/unit/helpers/upload_request";
import { CHUNK_SIZE_BYTES } from "@ogw_shared/utils/file.js";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHttpTransport } from "@ogw_internal/stores/microservice";
import { useInfraStore } from "@ogw_front/stores/infra";

const ZERO = 0;
const ONE = 1;
const TWO = 2;
const BAD_REQUEST = 400;
const SECOND_CHUNK_EXTRA_BYTES = 1000;
const schema = schemas.opengeodeweb_back.upload_file;
const INSTANCE_TOKEN = "instance-token";

describe("upload_file", () => {
  beforeEach(() => {
    setupActivePinia();
    const backStore = useBackStore();
    (backStore as { base_url: string }).base_url = "";
  });

  test("throw error", async () => {
    const backStore = useBackStore();
    const file = "toto";

    // Upload requires a real File; this intentionally passes an invalid runtime value to exercise its instanceof File guard, declared with @ts-expect-error instead of an unsafe type assertion.
    // @ts-expect-error intentionally invalid runtime type to test the File guard
    await expect(backStore.upload(file)).rejects.toThrow("file must be an instance of File");
  });

  test("onResponse", async () => {
    const feedbackStore = useFeedbackStore();
    const backStore = useBackStore();
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: () => ({ test: "ok" }),
    });
    const file = new File(["fake_file"], "fake_file.txt");
    let response_value = "";
    await backStore.upload(file, {
      response_function: (response: unknown) => {
        assertIsTestResponse(response);
        response_value = response.test;
      },
    });

    expect(feedbackStore.feedbacks).toHaveLength(ZERO);
    expect(response_value).toBe("ok");
  });

  test("small file uploads as a single raw-body chunk with filename in the query string", async () => {
    const feedbackStore = useFeedbackStore();
    const backStore = useBackStore();
    const receivedChunks: { index: string | undefined; total: string | undefined; body: string }[] =
      [];
    let receivedFilename: string | undefined = undefined;
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: async (event: H3Event) => {
        const query = getQuery(event);
        receivedFilename = queryString(query.filename);
        receivedChunks.push({
          index: queryString(query.chunk_index),
          total: queryString(query.total_chunks),
          body: await mockRequestBodyText(event),
        });
        return { test: "ok" };
      },
    });
    const file = new File(["fake_file_content"], "fake_file.txt", { type: "text/plain" });

    await backStore.upload(file);

    expect(feedbackStore.feedbacks).toHaveLength(ZERO);
    expect(receivedFilename).toBe("fake_file.txt");
    expect(receivedChunks).toStrictEqual([{ index: "0", total: "1", body: "fake_file_content" }]);
  });

  test("large file uploads sequentially as multiple chunks", async () => {
    const feedbackStore = useFeedbackStore();
    const backStore = useBackStore();
    const receivedChunks: { index: string | undefined; total: string | undefined; body: string }[] =
      [];
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: async (event: H3Event) => {
        const query = getQuery(event);
        receivedChunks.push({
          index: queryString(query.chunk_index),
          total: queryString(query.total_chunks),
          body: await mockRequestBodyText(event),
        });
        return { test: "ok" };
      },
    });
    const firstChunkContent = "a".repeat(CHUNK_SIZE_BYTES);
    const secondChunkContent = "b".repeat(SECOND_CHUNK_EXTRA_BYTES);
    const file = new File([firstChunkContent, secondChunkContent], "big_file.bin");

    await backStore.upload(file);

    expect(feedbackStore.feedbacks).toHaveLength(ZERO);
    expect(receivedChunks).toHaveLength(TWO);
    expect(receivedChunks[0]).toStrictEqual({ index: "0", total: "2", body: firstChunkContent });
    expect(receivedChunks[ONE]).toStrictEqual({ index: "1", total: "2", body: secondChunkContent });
  });

  test("upload sends the instance token", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    const backStore = useBackStore();
    const receivedAuthorizations: (string | undefined)[] = [];
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: (event: H3Event) => {
        receivedAuthorizations.push(getRequestHeader(event, "authorization"));
        return { test: "ok" };
      },
    });
    const file = new File(["a".repeat(CHUNK_SIZE_BYTES), "b"], "big_file.bin");

    await backStore.upload(file);

    // Every chunk is a request of its own
    expect(receivedAuthorizations).toStrictEqual([
      `Bearer ${INSTANCE_TOKEN}`,
      `Bearer ${INSTANCE_TOKEN}`,
    ]);
  });

  test("upload sends no instance token to a microservice not opting in", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    const receivedAuthorizations: (string | undefined)[] = [];
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: (event: H3Event) => {
        receivedAuthorizations.push(getRequestHeader(event, "authorization"));
        return { test: "ok" };
      },
    });
    const tracker = { start_request: vi.fn<() => void>(), stop_request: vi.fn<() => void>() };
    const file = new File(["fake_file"], "fake_file.txt");

    await useHttpTransport("app", "", tracker).upload({ schema, file });
    await useHttpTransport("made_up", "", tracker).upload({ schema, file });
    await useHttpTransport("back", "", tracker).upload({ schema, file });

    expect(receivedAuthorizations).toStrictEqual([undefined, undefined, undefined]);
  });

  test("upload sends no instance token before it is known", async () => {
    const receivedAuthorizations: (string | undefined)[] = [];
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: (event: H3Event) => {
        receivedAuthorizations.push(getRequestHeader(event, "authorization"));
        return { test: "ok" };
      },
    });

    await useBackStore().upload(new File(["fake_file"], "fake_file.txt"));

    expect(receivedAuthorizations).toStrictEqual([undefined]);
  });

  test("error response shows its description", async () => {
    const feedbackStore = useFeedbackStore();
    const backStore = useBackStore();
    const description = "Invalid filename: ../fake_file.txt";
    registerEndpoint(schema.$id, {
      method: "PUT",
      handler: (event) => {
        setResponseStatus(event, BAD_REQUEST);
        return { code: BAD_REQUEST, name: "Bad Request", description };
      },
    });
    const file = new File(["fake_file"], "fake_file.txt");

    await expect(backStore.upload(file)).rejects.toThrow(String(BAD_REQUEST));
    expect(feedbackStore.feedbacks).toHaveLength(ONE);
    expect(feedbackStore.feedbacks[ZERO]).toMatchObject({
      type: "error",
      code: BAD_REQUEST,
      name: "Bad Request",
      description,
    });
  });
});
