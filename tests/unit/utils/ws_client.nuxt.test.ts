// Third party imports
import { type Mock, describe, expect, test, vi } from "vitest";

// Local imports
import { initWebSocketClient } from "@ogw_internal/utils/ws_client";

const SESSION_URL = "ws://127.0.0.1:1234/ws";
const INSTANCE_TOKEN = "instance-token";

// The members of the vtk.js client that initWebSocketClient uses
interface FakeClient {
  connect: Mock<(config: object) => Promise<void>>;
  onConnectionError: Mock<() => void>;
  onConnectionClose: Mock<() => void>;
  beginBusy: Mock<() => void>;
}

// The connection resolves at once
function fakeClient(): FakeClient {
  return {
    connect: vi.fn<(config: object) => Promise<void>>().mockResolvedValue(undefined),
    onConnectionError: vi.fn<() => void>(),
    onConnectionClose: vi.fn<() => void>(),
    beginBusy: vi.fn<() => void>(),
  };
}

describe("viewer websocket connection", () => {
  test("sends the secret in the connection config", async () => {
    const client = fakeClient();

    await initWebSocketClient(SESSION_URL, client, { secret: INSTANCE_TOKEN });

    expect(client.connect).toHaveBeenCalledWith({
      application: "Viewer",
      sessionURL: SESSION_URL,
      secret: INSTANCE_TOKEN,
    });
  });

  test("leaves the default secret without a token", async () => {
    const client = fakeClient();

    await initWebSocketClient(SESSION_URL, client);

    expect(client.connect).toHaveBeenCalledWith({
      application: "Viewer",
      sessionURL: SESSION_URL,
    });
  });
});
