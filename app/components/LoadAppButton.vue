<script setup lang="ts">
interface Emits {
  click: [];
}
const emit = defineEmits<Emits>();
</script>

<template>
  <VBtn
    data-testid="loadAppButton"
    class="load-btn"
    text="Load the app"
    size="x-large"
    color="var(--ogw-launcher-button, white)"
    @click="emit('click')"
  />
</template>

<style scoped>
.load-btn {
  padding: 0 40px !important;
  height: 50px !important;
  border-radius: 8px;
  text-transform: none !important;
  font-weight: 600;
  letter-spacing: 0.5px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease !important;
}

.load-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
}
</style>
