// Third party imports
import { createApp, toWebHandler } from "h3";

// Local imports
import type { defineRawEventHandler } from "@geode/opengeodeweb-front/server/utils/typed_handler.ts";

// Posts the JSON body to the handler mounted on /echo of a fresh h3 app
async function post(
  handler: ReturnType<typeof defineRawEventHandler>,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  const app = createApp();
  app.use("/echo", handler);
  const response = await toWebHandler(app)(
    new Request("http://localhost/echo", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
  return response;
}

export { post };
