// Third party imports
import { createFetch } from "ofetch";
import { vi } from "vitest";

// The error ofetch throws when the microservice answers this error response, or when the network fails with this error
async function fetchErrorOf(failure: Response | Error): Promise<unknown> {
  const fetch = vi.fn<typeof globalThis.fetch>();
  if (failure instanceof Error) {
    fetch.mockRejectedValue(failure);
  } else {
    fetch.mockResolvedValue(failure);
  }
  try {
    await createFetch({ fetch })("http://localhost:5000/save_viewable_file", { method: "POST" });
  } catch (error) {
    return error;
  }
  throw new Error("The request was expected to fail");
}

export { fetchErrorOf };
