// Node imports
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// The secret every microservice of an app instance (back, viewer, extension backs) requires
const MICROSERVICES_TOKEN_ENV = "OGW_MICROSERVICES_TOKEN";
const TOKEN_BYTES = 32;
// The scheme is case-insensitive (RFC 9110)
const BEARER_REGEX = /^Bearer +(?<token>\S+)$/iu;

let generatedToken: string | undefined = undefined;

function generateMicroservicesToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

function envMicroservicesToken(): string | undefined {
  const envToken = process.env[MICROSERVICES_TOKEN_ENV];
  return envToken === "" ? undefined : envToken;
}

function hasEnvMicroservicesToken(): boolean {
  return envMicroservicesToken() !== undefined;
}

// The token given by the process that started this server (desktop app, cloud), or else one
// Generated for the lifetime of this server. It is kept out of process.env on purpose
function getMicroservicesToken(): string {
  const envToken = envMicroservicesToken();
  if (envToken !== undefined) {
    return envToken;
  }
  generatedToken ??= generateMicroservicesToken();
  return generatedToken;
}

function microservicesTokenEnv(token = getMicroservicesToken()): Record<string, string> {
  return { [MICROSERVICES_TOKEN_ENV]: token };
}

function microservicesAuthHeaders(token = getMicroservicesToken()): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

// Whether an Authorization header holds the instance token of the environment, never the generated one: no
// Outside caller can know it. The digests are compared in constant time: neither the token nor its length leaks
function hasMicroservicesToken(authorization: string | undefined): boolean {
  const envToken = envMicroservicesToken();
  const token = BEARER_REGEX.exec(authorization ?? "")?.groups?.token;
  if (envToken === undefined || token === undefined) {
    return false;
  }
  return timingSafeEqual(sha256(token), sha256(envToken));
}

export {
  MICROSERVICES_TOKEN_ENV,
  generateMicroservicesToken,
  getMicroservicesToken,
  hasEnvMicroservicesToken,
  hasMicroservicesToken,
  microservicesAuthHeaders,
  microservicesTokenEnv,
};
