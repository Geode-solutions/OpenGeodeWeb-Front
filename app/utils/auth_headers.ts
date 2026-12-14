import type { AuthToken } from "@ogw_front/types/server";

// The `Authorization` header carrying the user's Firebase ID token, or no header without a token.
function authorizationHeaders(authToken?: AuthToken): Record<string, string> {
  if (authToken === undefined) {
    return {};
  }
  return { Authorization: `Bearer ${authToken}` };
}

export { authorizationHeaders };
