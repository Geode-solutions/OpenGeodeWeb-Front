import { captureCloudTokenParam } from "@ogw_front/utils/cloud";

// The router plugin of Nuxt (enforce "pre", so order -20) reads the address for the first navigation: this plugin
// Takes `#cloud_token=` out of it before
export default defineNuxtPlugin({
  name: "cloud-token",
  // oxlint-disable-next-line no-magic-numbers -- Nuxt reads the plugin order as a literal at build time
  order: -25,
  setup() {
    captureCloudTokenParam();
  },
});
