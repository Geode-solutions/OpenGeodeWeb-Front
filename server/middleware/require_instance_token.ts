// Third party imports
import {
  type H3Event,
  defineEventHandler,
  getRequestHeader,
  setResponseHeader,
  setResponseStatus,
} from "h3";
import { consola } from "consola";
import { useRuntimeConfig } from "nitropack/runtime";

// Local imports
import {
  MICROSERVICES_TOKEN_ENV,
  hasEnvMicroservicesToken,
  hasMicroservicesToken,
} from "@geode/opengeodeweb-front/server/utils/microservices_token.ts";
import type { ErrorResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { appMode } from "@geode/opengeodeweb-front/shared/app_mode.ts";

const UNAUTHORIZED = 401;

// Same body as the typed routes' errors, so the client reads it the same way
function unauthorized(event: H3Event): ErrorResponse {
  setResponseStatus(event, UNAUTHORIZED, "Unauthorized");
  setResponseHeader(event, "WWW-Authenticate", "Bearer");
  return {
    code: UNAUTHORIZED,
    name: "Unauthorized",
    description:
      'Missing or wrong instance token: send it in the header "Authorization: Bearer <token>"',
  };
}

// The app server of a cloud instance is open to the internet: every route, present or future, requires
// The instance token. Only the public assets are left out: Nitro serves them before any middleware.
// The local servers are left open to the scripts of the user's machine.
export default defineEventHandler((event): ErrorResponse | undefined => {
  if (useRuntimeConfig().public.MODE !== appMode.CLOUD_SERVER) {
    return undefined;
  }
  if (hasMicroservicesToken(getRequestHeader(event, "authorization"))) {
    return undefined;
  }
  if (!hasEnvMicroservicesToken()) {
    consola.error(
      `[require_instance_token] ${MICROSERVICES_TOKEN_ENV} is not set: every request is refused`,
    );
  }
  return unauthorized(event);
});
