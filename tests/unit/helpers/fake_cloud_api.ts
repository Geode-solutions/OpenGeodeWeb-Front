// Node imports
import http, { ServerResponse } from "node:http";
import { Socket } from "node:net";
import { inspect } from "node:util";
import { once } from "node:events";

// Third party imports
import { type H3Event, createEvent } from "h3";
import { consola } from "consola";
import { vi } from "vitest";

const LICENSE_SIGNATURE = "secret-signature";
const LICENSE = `[VIEWABLES]\nlic_ver = 200\nsig = ${LICENSE_SIGNATURE}\n`;
const AUTHORIZATION = "Bearer firebase-token";
const SUCCESS = 200;

interface FakeAnswer {
  status?: number;
  body?: object;
  // Never answers, like a dead network
  hangs?: boolean;
}

interface FakeCloudApi {
  url: string;
  received: { route: string | undefined; authorization: string | undefined }[];
  close: () => Promise<void>;
}

// Records every request, and gives them all the same answer
async function startFakeCloudApi({
  status = SUCCESS,
  body = { license: LICENSE, expiry: "2027-01-01" },
  hangs = false,
}: FakeAnswer = {}): Promise<FakeCloudApi> {
  const received: FakeCloudApi["received"] = [];
  const server = http.createServer((request, response) => {
    received.push({ route: request.url, authorization: request.headers.authorization });
    if (hangs) {
      return;
    }
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(body));
  });
  server.listen(0, "localhost");
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake Cloud API is not listening on a port");
  }
  async function close(): Promise<void> {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
  return { url: `http://localhost:${address.port}/api`, received, close };
}

function eventWith(authorization?: string): H3Event {
  const request = new http.IncomingMessage(new Socket());
  if (authorization !== undefined) {
    request.headers.authorization = authorization;
  }
  return createEvent(request, new ServerResponse(request));
}

// Silences consola, and returns a function giving everything it was asked to log, whatever the log level
function recordLogs(): () => string {
  const spies = (["debug", "info", "warn", "error"] as const).map((level) =>
    vi.spyOn(consola, level).mockReturnValue(undefined),
  );
  return () =>
    inspect(
      spies.map((spy) => spy.mock.calls),
      { depth: Infinity, maxStringLength: Infinity },
    );
}

export { AUTHORIZATION, LICENSE, LICENSE_SIGNATURE, eventWith, recordLogs, startFakeCloudApi };
export type { FakeCloudApi };
