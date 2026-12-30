// Third party imports
import { type H3Event, createError, getRequestHeader } from "h3";
import cloud_api_schemas from "@geode/cloud-api/cloud_api_typed_schemas.js";
import { useRuntimeConfig } from "nitropack/runtime";

// Local imports
import { fetchSchema } from "@geode/opengeodeweb-front/shared/utils/fetch_schema.ts";
import { toErrorResponse } from "@geode/opengeodeweb-front/shared/utils/error_response.ts";

// Read by the Geode libraries: the text of one or more licenses, one INI section per product
const GEODE_LICENSE_ENV = "GEODE_LICENSE_DATA";
// For both attempts together
const GEODE_LICENSE_TIMEOUT_MS = 30_000;
const BAD_GATEWAY = 502;
const SECTION_REGEX = /^[ \t]*\[[^[\]\r\n]+\][ \t]*$/mu;
const VEASE_SECTION_REGEX = /^[ \t]*\[VIEWABLES\][ \t]*$/mu;

// Never logs nor throws the answer itself: it holds the license
async function fetchVeaseLicense(event: H3Event, authorization: string): Promise<string> {
  const answer = await fetchSchema({
    schema: cloud_api_schemas.cloud_api.license.vease,
    baseURL: useRuntimeConfig(event).public.CLOUD_API_URL,
    headers: { Authorization: authorization },
    timeout: GEODE_LICENSE_TIMEOUT_MS,
  });
  if (
    typeof answer !== "object" ||
    answer === null ||
    !("license" in answer) ||
    typeof answer.license !== "string" ||
    answer.license === ""
  ) {
    throw new Error("the answer holds no license");
  }
  return answer.license;
}

// The environment that gives the back-ends the license of the logged in user, added to the licenses this server
// Already has. Empty without a user, or when the license of the server must be left as it is
async function geodeLicenseEnv(event: H3Event): Promise<Record<string, string>> {
  const authorization = getRequestHeader(event, "authorization");
  if (authorization === undefined) {
    return {};
  }
  const ownLicense = process.env[GEODE_LICENSE_ENV] ?? "";
  // Text in another format (base64) cannot be completed
  if (
    ownLicense !== "" &&
    (!SECTION_REGEX.test(ownLicense) || VEASE_SECTION_REGEX.test(ownLicense))
  ) {
    return {};
  }
  try {
    const license = await fetchVeaseLicense(event, authorization);
    return {
      [GEODE_LICENSE_ENV]: ownLicense === "" ? license : `${ownLicense}\n\n${license}`,
    };
  } catch (error) {
    // Without the error as its cause, which is logged with the token of the user
    throw createError({
      statusCode: BAD_GATEWAY,
      statusMessage: "Bad Gateway",
      message: `Unable to get the Vease license: ${toErrorResponse(error).description}`,
    });
  }
}

export { GEODE_LICENSE_TIMEOUT_MS, geodeLicenseEnv };
