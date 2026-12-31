<script setup lang="ts">
import { FEATURE_VIDEO_HEIGHT, FEATURE_VIDEO_WIDTH } from "@ogw_shared/feature_video";
import type { Url } from "@ogw_front/types/files";
import { useRafFn } from "@vueuse/core";

interface Props {
  source: Url;
  // Where it starts, in seconds
  start?: number;
  enlargeable?: boolean;
}
const { source, start = 0, enlargeable = false } = defineProps<Props>();

interface Emits {
  // The video cannot be read
  error: [];
  // From this time, in seconds
  enlarge: [time: number];
}
const emit = defineEmits<Emits>();

const PERCENT = 100;
// How far an arrow key moves in the video
const KEY_STEP = 5;

const video = useTemplateRef<HTMLVideoElement>("video");
const playing = ref(false);
const progress = ref(0);

// At each frame: the timeupdate event only comes four times per second
useRafFn(() => {
  if (video.value && playing.value) {
    progress.value = (video.value.currentTime / video.value.duration) * PERCENT || 0;
  }
});

function seek(percent: number): void {
  progress.value = Math.min(Math.max(percent, 0), PERCENT);
  if (video.value?.duration) {
    video.value.currentTime = (progress.value / PERCENT) * video.value.duration;
  }
}

function goToStart(): void {
  if (video.value && start > 0) {
    video.value.currentTime = start;
  }
}

function enlarge(): void {
  if (enlargeable) {
    emit("enlarge", video.value?.currentTime ?? 0);
  }
}

function togglePlay(): void {
  if (playing.value) {
    video.value?.pause();
  } else {
    void video.value?.play();
  }
}
</script>

<template>
  <div :class="$style.screen">
    <video
      ref="video"
      :key="source"
      :src="source"
      :class="$style.video"
      :width="FEATURE_VIDEO_WIDTH"
      :height="FEATURE_VIDEO_HEIGHT"
      autoplay
      loop
      muted
      playsinline
      data-testid="featureVideo"
      @click="togglePlay"
      @dblclick="enlarge"
      @loadedmetadata="goToStart"
      @play="playing = true"
      @pause="playing = false"
      @error="emit('error')"
    />
    <div :class="[$style.controls, { [$style.playing]: playing }]">
      <v-btn
        :icon="playing ? 'ph-pause' : 'ph-play'"
        variant="text"
        size="small"
        :aria-label="$t(playing ? 'featureCard.pause' : 'featureCard.play')"
        data-testid="featureVideoPlay"
        @click="togglePlay"
      />
      <v-slider
        :model-value="progress"
        :max="PERCENT"
        :step="0"
        :thumb-size="12"
        :track-size="4"
        color="accent"
        :aria-label="$t('featureCard.position')"
        hide-details
        data-testid="featureVideoSeek"
        @update:model-value="seek"
        @keydown.left.capture.stop.prevent="seek(progress - KEY_STEP)"
        @keydown.right.capture.stop.prevent="seek(progress + KEY_STEP)"
      />
      <v-btn
        v-if="enlargeable"
        icon="ph-corners-out"
        variant="text"
        size="small"
        :aria-label="$t('featureCard.enlarge')"
        data-testid="featureVideoEnlarge"
        @click="enlarge"
      />
    </div>
  </div>
</template>

<style module>
.screen {
  position: relative;
  overflow: hidden;
  border-radius: 6px;
}
.video {
  display: block;
  width: 100%;
  height: auto;
}
/* Light on a dark fade: readable on any image of the video, in both themes */
.controls {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 4px 4px;
  background: linear-gradient(transparent, rgb(12 40 37 / 0.65));
  color: #e8eef0;
}
/* Out of the way of the video while it plays, unless the mouse or the keyboard is on it */
.playing {
  opacity: 0;
  transition: opacity 0.2s;
}
.screen:hover .playing,
.playing:focus-within {
  opacity: 1;
}
</style>
