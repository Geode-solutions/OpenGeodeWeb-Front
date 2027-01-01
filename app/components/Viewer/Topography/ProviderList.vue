<script setup lang="ts">
import { type TopographyProvider, useTopographyStore } from "@ogw_front/stores/topography";
import { useCountryNames } from "@ogw_front/composables/country_names";

// The providers of the project area. They are listed without contacting them
const topographyStore = useTopographyStore();
const { countryName } = useCountryNames();
const providers = ref<readonly TopographyProvider[] | undefined>(undefined);
const failed = ref(false);

onMounted(async () => {
  try {
    providers.value = await topographyStore.listProviders();
  } catch {
    // Already reported by the request feedback
    failed.value = true;
  }
});
</script>

<template>
  <p v-if="failed" class="text-body-2">{{ $t("onlineData.providersFailed") }}</p>
  <v-progress-linear v-else-if="providers === undefined" indeterminate color="primary" />
  <p v-else-if="providers.length === 0" class="text-body-2">{{ $t("onlineData.noProvider") }}</p>
  <div
    v-for="provider in providers"
    :key="provider.id"
    data-testid="topographyProvider"
    class="mb-3"
  >
    <div class="text-body-2 font-weight-medium">
      {{ provider.provider }}, {{ countryName(provider.country) }}
    </div>
    <div class="text-caption">{{ provider.name }}</div>
    <div class="text-caption text-medium-emphasis text-break">{{ provider.licence }}</div>
  </div>
</template>
