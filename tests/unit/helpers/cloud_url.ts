// Sets the cloud_url query param of the page, or removes it without a value
function setCloudUrlParam(value?: string): void {
  const search = value === undefined ? "" : `?cloud_url=${encodeURIComponent(value)}`;
  globalThis.history.replaceState(undefined, "", `/${search}`);
}

export { setCloudUrlParam };
