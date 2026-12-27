// Third party imports
import { type EventHandler, createApp, eventHandler, toWebHandler } from "h3";

const NEXT_HANDLER_BODY = { handled: true };

interface MiddlewareAnswer {
  status: number;
  authenticate: string | undefined;
  body: unknown;
}

// Sends a request to a fresh h3 app: the middleware, then a handler answering NEXT_HANDLER_BODY to
// Every request the middleware lets through
async function getThroughMiddleware(
  middleware: EventHandler,
  route: string,
  { method = "GET", headers = {} }: { method?: string; headers?: Record<string, string> } = {},
): Promise<MiddlewareAnswer> {
  const app = createApp();
  app.use(middleware);
  app.use(eventHandler(() => NEXT_HANDLER_BODY));
  const response = await toWebHandler(app)(
    new Request(`http://localhost${route}`, { method, headers }),
  );
  const body: unknown = await response.json();
  return {
    status: response.status,
    authenticate: response.headers.get("WWW-Authenticate") ?? undefined,
    body,
  };
}

export { NEXT_HANDLER_BODY, getThroughMiddleware };
