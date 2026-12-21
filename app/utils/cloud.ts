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

function fragmentToken(hash: string): string | undefined {
  const value = fragmentParams(hash).get(CLOUD_TOKEN_PARAM);
  if (value === null || value === "") {
    return undefined;
  }
  return value;
}

// Kept in memory once taken out of the address bar
let capturedToken: string | undefined = undefined;

// Removes `#cloud_token=` from the address bar, leaving any other fragment as it was
function dropTokenFragment(url: URL): void {
  const fragment = fragmentParams(url.hash);
  if (fragment.has(CLOUD_TOKEN_PARAM)) {
    fragment.delete(CLOUD_TOKEN_PARAM);
    url.hash = fragment.toString();
  }
}

// Called before the router reads the address: it would take the fragment for an anchor and, in development,
// Log it as a scroll target it cannot find
function captureCloudTokenParam(): void {
  const token = fragmentToken(globalThis.location.hash);
  if (token === undefined) {
    return;
  }
  capturedToken = token;
  const url = new URL(globalThis.location.href);
  dropTokenFragment(url);
  globalThis.history.replaceState(globalThis.history.state, "", url);
}

// The instance token of the running service given by `?cloud_url=`
function getCloudTokenParam(): string | undefined {
  return capturedToken ?? fragmentToken(globalThis.location.hash);
}

// Drops `?cloud_url=` and `#cloud_token=` from the address bar, keeping the router's history state, so a later "Load the app" launches a new service.
function clearCloudUrlParam(): void {
  capturedToken = undefined;
  const url = new URL(globalThis.location.href);
  if (!url.searchParams.has(CLOUD_URL_PARAM) && fragmentToken(url.hash) === undefined) {
    return;
  }
  url.searchParams.delete(CLOUD_URL_PARAM);
  dropTokenFragment(url);
  globalThis.history.replaceState(globalThis.history.state, "", url);
}

export { captureCloudTokenParam, clearCloudUrlParam, getCloudTokenParam, getCloudUrlParam };
