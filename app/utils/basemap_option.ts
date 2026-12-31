// Apps opt in with `ogwFront.basemap` in their app.config.ts: without it, no map is built or offered
function readBasemapOption(appConfig: ReturnType<typeof useAppConfig>): boolean {
  // The resolved type holds the layer's literal default (false): widen it to the config input type
  const ogwFront: { basemap?: boolean } | undefined = appConfig.ogwFront;
  return ogwFront?.basemap === true;
}

export { readBasemapOption };
