// Third party imports
import type { FetchOptions, FetchRequest, FetchResponse, ResolvedFetchOptions } from "ofetch";

// Resolves a mocked `$fetch` call's `onResponse` hook with a successful response.
// Kept outside the test bodies so no branching logic lives inside `test()` blocks.
async function respondWithSuccess(
  options: FetchOptions | undefined,
  request: FetchRequest,
  data: { url: string },
): Promise<void> {
  const onResponse = options?.onResponse;
  if (typeof onResponse !== "function") {
    return;
  }
  const response: FetchResponse<typeof data> = Object.assign(
    new Response(undefined, { status: 200 }),
    { _data: data },
  );
  const resolvedOptions: ResolvedFetchOptions = { headers: new Headers() };
  await onResponse({ request, options: resolvedOptions, response });
}

export { respondWithSuccess };
