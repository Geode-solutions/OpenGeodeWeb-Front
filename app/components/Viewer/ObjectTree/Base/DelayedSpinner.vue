<script setup lang="ts">
import { useTimeout } from "@vueuse/core";

// A short wait shows no spinner: it would only blink
const DELAY_MILLISECONDS = 300;

const { ready } = useTimeout(DELAY_MILLISECONDS, { controls: true });
</script>

<template>
  <v-progress-circular
    v-if="ready"
    indeterminate
    size="12"
    width="2"
    color="primary"
    class="flex-shrink-0 ms-2"
  />
</template>
