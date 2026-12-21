// Node imports
import http from "node:http";
import { once } from "node:events";

// Third party imports
import { Decoder, encode } from "@msgpack/msgpack";
import { UnChunker, generateChunks } from "wslink/src/WebsocketConnection/chunking.js";
import { WebSocketServer } from "ws";

const HELLO_ID = "system:hello";
const MAX_MSG_SIZE = 524_288;

interface FakeServer {
  port: number;
  // What each client sent: the Authorization header, or the wslink hello secret
  received: (string | undefined)[];
  close: () => Promise<void>;
}

function listeningPort(server: http.Server): number {
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake server is not listening on a port");
  }
  return address.port;
}

async function closeServer(server: http.Server): Promise<void> {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}

// Records the Authorization header of every request, like the back kill route
async function startFakeHttpServer(): Promise<FakeServer> {
  const received: (string | undefined)[] = [];
  const server = http.createServer((request, response) => {
    received.push(request.headers.authorization);
    response.end();
  });
  server.listen(0, "localhost");
  await once(server, "listening");
  async function close(): Promise<void> {
    await closeServer(server);
  }
  return { port: listeningPort(server), received, close };
}

function helloSecret(message: unknown): string | undefined {
  if (typeof message !== "object" || message === null || !("args" in message)) {
    return undefined;
  }
  const { args } = message;
  if (!Array.isArray(args)) {
    return undefined;
  }
  const hello: unknown = args.at(0);
  if (typeof hello !== "object" || hello === null || !("secret" in hello)) {
    return undefined;
  }
  return String(hello.secret);
}

function isHello(message: unknown): boolean {
  return (
    typeof message === "object" && message !== null && "id" in message && message.id === HELLO_ID
  );
}

// Records the secret of every wslink hello, answers it, then closes the connection
async function startFakeWslinkServer(): Promise<FakeServer> {
  const received: (string | undefined)[] = [];
  const server = http.createServer();
  const wsServer = new WebSocketServer({ server, path: "/ws" });
  wsServer.on("connection", (socket) => {
    const unChunker = new UnChunker();
    async function answerHello(raw: Buffer): Promise<void> {
      const message = await unChunker.processChunk(
        new Blob([Uint8Array.from(raw)]),
        () => new Decoder(),
      );
      if (!isHello(message)) {
        return;
      }
      received.push(helloSecret(message));
      for (const chunk of generateChunks(encode({ id: HELLO_ID, result: {} }), MAX_MSG_SIZE)) {
        socket.send(chunk);
      }
      socket.close();
    }
    socket.on("message", (raw: Buffer) => {
      void answerHello(raw);
    });
  });
  server.listen(0, "localhost");
  await once(server, "listening");
  async function close(): Promise<void> {
    wsServer.close();
    await closeServer(server);
  }
  return { port: listeningPort(server), received, close };
}

export { startFakeHttpServer, startFakeWslinkServer };
export type { FakeServer };
