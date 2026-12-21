import type { StoreId } from "@ogw_front/types/identifiers";
import { useInfraStore } from "@ogw_front/stores/infra";

// The app server and the cloud API do not check the instance token: the app server is the one that
// Gives it, and the cloud API takes the Firebase token of the user in the same header
const STORES_WITHOUT_INSTANCE_TOKEN: ReadonlySet<StoreId> = new Set(["app", "api"]);

function hasAuthorization(headers: Record<string, string>): boolean {
  return Object.keys(headers).some((name) => name.toLowerCase() === "authorization");
}

// The headers of a request to a microservice (back, extension backs), with the instance token they
// Require. An Authorization header given by the caller is kept
function withInstanceToken(
  storeId: StoreId,
  headers: Record<string, string> = {},
): Record<string, string> {
  const token = useInfraStore().microservices_token;
  if (
    token === undefined ||
    STORES_WITHOUT_INSTANCE_TOKEN.has(storeId) ||
    hasAuthorization(headers)
  ) {
    return headers;
  }
  return { ...headers, Authorization: `Bearer ${token}` };
}

export { withInstanceToken };
