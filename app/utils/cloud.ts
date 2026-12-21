import type { Url } from "@ogw_front/types/files";
import { consola } from "consola";

const CLOUD_URL_PARAM = "cloud_url";
// In the fragment, which browsers never send to servers: `?cloud_url=<host>#cloud_token=<token>`
const CLOUD_TOKEN_PARAM = "cloud_token";
const CLOUD_RUN_HOST_SUFFIX = ".run.app";

// Hostname of an already running Cloud Run service passed as `?cloud_url=`, restricted to Cloud Run hosts so a crafted link cannot point the app at an arbitrary server.
function getCloudUrlParam(): Url | undefined {
  const value = new URLSearchParams(globalThis.location.search).get(CLOUD_URL_PARAM);
  if (value === null || value === "") {
    return undefined;
  }
  const url_string = value.includes("://") ? value : `https://${value}`;
  let hostname = "";
  try {
    ({ hostname } = new URL(url_string));
  } catch {
    consola.warn(`[Cloud] Invalid ${CLOUD_URL_PARAM}:`, value);
    return undefined;
  }
  if (!hostname.endsWith(CLOUD_RUN_HOST_SUFFIX)) {
    consola.warn(`[Cloud] Ignoring ${CLOUD_URL_PARAM}, not a Cloud Run host:`, hostname);
    return undefined;
  }
  return hostname;
}

function fragmentParams(hash: string): URLSearchParams {
  return new URLSearchParams(hash.replace(/^#/u, ""));
}

// The instance token of the running service given by `?cloud_url=`
function getCloudTokenParam(): string | undefined {
  const value = fragmentParams(globalThis.location.hash).get(CLOUD_TOKEN_PARAM);
  if (value === null || value === "") {
    return undefined;
  }
  return value;
}

// Drops `?cloud_url=` and `#cloud_token=` from the address bar, keeping the router's history state, so a later "Load the app" launches a new service.
function clearCloudUrlParam(): void {
  const url = new URL(globalThis.location.href);
  const fragment = fragmentParams(url.hash);
  if (!url.searchParams.has(CLOUD_URL_PARAM) && !fragment.has(CLOUD_TOKEN_PARAM)) {
    return;
  }
  url.searchParams.delete(CLOUD_URL_PARAM);
  fragment.delete(CLOUD_TOKEN_PARAM);
  url.hash = fragment.toString();
  globalThis.history.replaceState(globalThis.history.state, "", url);
}

export { clearCloudUrlParam, getCloudTokenParam, getCloudUrlParam };
