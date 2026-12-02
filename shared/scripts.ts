// Node imports

// Third party imports

// Local imports
import { consola } from "consola";
import { fetchSchema } from "./utils/fetch_schema.js";

import opengeodeweb_front_schemas from "@geode/opengeodeweb-front/opengeodeweb_front_schemas.json" with { type: "json" };

async function setAppBaseUrl(appBaseUrl: string): Promise<unknown> {
  consola.info("[API] setAppBaseUrl", appBaseUrl);
  const schema = opengeodeweb_front_schemas.api.microservice.app.set_app_base_url;
  const params = { baseUrl: appBaseUrl };
  const result = await fetchSchema({ schema, params, baseURL: appBaseUrl });
  return result;
}

async function setBackBaseUrl(appBaseUrl: string, backBaseUrl: string): Promise<unknown> {
  consola.info("[API] setBackBaseUrl", appBaseUrl, backBaseUrl);
  const schema = opengeodeweb_front_schemas.api.microservice.app.set_back_base_url;
  const params = { baseUrl: backBaseUrl };
  const result = await fetchSchema({ schema, params, baseURL: appBaseUrl });
  return result;
}

async function setViewerBaseUrl(appBaseUrl: string, viewerBaseUrl: string): Promise<unknown> {
  consola.info("[API] setViewerBaseUrl", appBaseUrl, viewerBaseUrl);
  const schema = opengeodeweb_front_schemas.api.microservice.app.set_viewer_base_url;
  const params = { baseUrl: viewerBaseUrl };
  const result = await fetchSchema({ schema, params, baseURL: appBaseUrl });
  return result;
}

async function setIsAppReady(appBaseUrl: string, isReady: boolean): Promise<unknown> {
  consola.info("[API] setIsAppReady", isReady);
  const schema = opengeodeweb_front_schemas.api.microservice.app.set_is_app_ready;
  const params = { isReady };
  const result = await fetchSchema({ schema, params, baseURL: appBaseUrl });
  return result;
}

async function getIsAppReady(appBaseUrl: string): Promise<unknown> {
  consola.info("[API] getIsAppReady");
  const schema = opengeodeweb_front_schemas.api.microservice.app.get_is_app_ready;
  const result = await fetchSchema({ schema, baseURL: appBaseUrl });
  return result;
}

// The server exits before answering: the request fails even when the server stops
async function killApp(appBaseUrl: string): Promise<unknown> {
  consola.info("[API] killApp", appBaseUrl);
  const schema = opengeodeweb_front_schemas.api.local.app.kill;
  const result = await fetchSchema({ schema, baseURL: appBaseUrl });
  return result;
}

export { getIsAppReady, killApp, setAppBaseUrl, setBackBaseUrl, setIsAppReady, setViewerBaseUrl };
