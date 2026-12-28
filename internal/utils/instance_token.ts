import { useInfraStore } from "@ogw_front/stores/infra";

// Whether a microservice asked for the instance token: only the ones checking it opt in (back,
// Extension backs, the app server of a cloud instance), so a new microservice never gets it by default
interface InstanceTokenOptIn {
  instance_token?: boolean;
}

function hasAuthorization(headers: Record<string, string>): boolean {
  return Object.keys(headers).some((name) => name.toLowerCase() === "authorization");
}

// The headers of a request to a microservice, with the instance token when it opted in and the
// Token is known. An Authorization header given by the caller is kept
function withInstanceToken(
  { instance_token = false }: InstanceTokenOptIn,
  headers: Record<string, string> = {},
): Record<string, string> {
  const token = useInfraStore().microservices_token;
  if (!instance_token || token === undefined || hasAuthorization(headers)) {
    return headers;
  }
  return { ...headers, Authorization: `Bearer ${token}` };
}

export { withInstanceToken };
export type { InstanceTokenOptIn };
