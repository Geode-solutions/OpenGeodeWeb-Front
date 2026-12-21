// Node imports
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  type FakeServer,
  startFakeHttpServer,
  startFakeWslinkServer,
} from "@ogw_tests/unit/helpers/fake_microservice_servers";
import {
  MICROSERVICES_TOKEN_ENV,
  generateMicroservicesToken,
  getMicroservicesToken,
  microservicesAuthHeaders,
  microservicesTokenEnv,
} from "@geode/opengeodeweb-front/server/utils/microservices_token.ts";
import { tokenCheckingEntry, tokenCheckingScript } from "@ogw_tests/unit/helpers/token_scripts";
import { cleanupBackend } from "@geode/opengeodeweb-front/server/utils/cleanup.ts";
import { createServerWsRpcClient } from "@geode/opengeodeweb-front/server/utils/ws_client.ts";
import { runExtensionServer } from "@geode/opengeodeweb-front/server/utils/microservices.ts";
import { runScript } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";

vi.setConfig({ testTimeout: 10_000 });

const BASE64URL_32_BYTES = /^[\w-]{43}$/u;
const ENV_TOKEN = "env-token";
const SCRIPT_TIMEOUT_SECONDS = 5;

describe("microservices token", () => {
  let tempFolder = "";

  beforeEach(() => {
    tempFolder = fs.mkdtempSync(path.join(os.tmpdir(), "ogw-token-"));
    vi.stubEnv(MICROSERVICES_TOKEN_ENV, "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(tempFolder, { recursive: true, force: true });
  });

  describe("instance token", () => {
    test("generates 32 random bytes in base64url", () => {
      const token = generateMicroservicesToken();

      expect(token).toMatch(BASE64URL_32_BYTES);
      expect(generateMicroservicesToken()).not.toBe(token);
    });

    test("reads the token from the environment", () => {
      vi.stubEnv(MICROSERVICES_TOKEN_ENV, ENV_TOKEN);

      expect(getMicroservicesToken()).toBe(ENV_TOKEN);
    });

    test("generates the token once when the environment has none", () => {
      const token = getMicroservicesToken();

      expect(token).toMatch(BASE64URL_32_BYTES);
      expect(getMicroservicesToken()).toBe(token);
      expect(process.env[MICROSERVICES_TOKEN_ENV]).toBe("");
    });

    test("builds the environment and the header of a token", () => {
      expect(microservicesTokenEnv("t")).toStrictEqual({ OGW_MICROSERVICES_TOKEN: "t" });
      expect(microservicesAuthHeaders("t")).toStrictEqual({ Authorization: "Bearer t" });
    });
  });

  describe("microservices launch", () => {
    test("runScript gives the instance token to the microservice", async () => {
      const script = tokenCheckingScript(getMicroservicesToken());

      const child = await runScript("", "node", ["-e", script], "ready", SCRIPT_TIMEOUT_SECONDS);
      child.kill();

      expect(child.pid).toBeDefined();
    });

    test("runExtensionServer gives the instance token and the port to the server", async () => {
      const entryPath = tokenCheckingEntry(tempFolder, getMicroservicesToken());

      const { port, child } = await runExtensionServer(entryPath);
      child.kill();

      expect(port).toBeGreaterThan(0);
    });
  });

  describe("microservices kill", () => {
    let server: FakeServer | undefined = undefined;

    afterEach(async () => {
      await server?.close();
      server = undefined;
    });

    function writeMicroservices(microservice: object): void {
      fs.writeFileSync(
        path.join(tempFolder, "microservices.json"),
        JSON.stringify({ microservices: [microservice] }),
      );
    }

    test("sends the token to the back", async () => {
      server = await startFakeHttpServer();
      writeMicroservices({
        type: "back",
        name: "back",
        port: server.port,
        url: `http://localhost:${server.port}/kill`,
        method: "POST",
      });

      await cleanupBackend(tempFolder, "t");

      expect(server.received).toStrictEqual(["Bearer t"]);
    });

    test("sends the instance token to the back by default", async () => {
      vi.stubEnv(MICROSERVICES_TOKEN_ENV, ENV_TOKEN);
      server = await startFakeHttpServer();
      writeMicroservices({
        type: "back",
        name: "back",
        port: server.port,
        url: `http://localhost:${server.port}/kill`,
        method: "POST",
      });

      await cleanupBackend(tempFolder);

      expect(server.received).toStrictEqual([`Bearer ${ENV_TOKEN}`]);
    });

    test("sends the token as the viewer secret", async () => {
      server = await startFakeWslinkServer();
      writeMicroservices({
        type: "viewer",
        name: "viewer",
        port: server.port,
        url: `ws://localhost:${server.port}/ws`,
      });

      await cleanupBackend(tempFolder, "t");

      expect(server.received).toStrictEqual(["t"]);
    });

    test("the server viewer client sends the instance token by default", async () => {
      vi.stubEnv(MICROSERVICES_TOKEN_ENV, ENV_TOKEN);
      server = await startFakeWslinkServer();

      const client = createServerWsRpcClient(`ws://localhost:${server.port}/ws`);
      await client.ready;
      client.close();

      expect(server.received).toStrictEqual([ENV_TOKEN]);
    });
  });
});
