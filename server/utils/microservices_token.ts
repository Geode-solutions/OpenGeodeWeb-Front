// Node imports
import { randomBytes } from "node:crypto";

// The secret every microservice of an app instance (back, viewer, extension backs) requires
const MICROSERVICES_TOKEN_ENV = "OGW_MICROSERVICES_TOKEN";
const TOKEN_BYTES = 32;

let generatedToken: string | undefined = undefined;

function generateMicroservicesToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

// The token given by the process that started this server (desktop app, cloud), or else one
// Generated for the lifetime of this server. It is kept out of process.env on purpose
function getMicroservicesToken(): string {
  const envToken = process.env[MICROSERVICES_TOKEN_ENV];
  if (envToken !== undefined && envToken !== "") {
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

export {
  MICROSERVICES_TOKEN_ENV,
  generateMicroservicesToken,
  getMicroservicesToken,
  microservicesAuthHeaders,
  microservicesTokenEnv,
};
