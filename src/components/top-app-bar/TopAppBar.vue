<script setup lang="ts">
// Copyright 2026, miuix-vue contributors
// SPDX-License-Identifier: Apache-2.0
//
// Ported from miuix-ui/.../basic/TopAppBar.kt TopAppBarLayout.
//
// Constants:
//   TitlePadding 26; NavigationIconPadding 16; ActionIconPadding 16
//   CollapsedHeight 52; LargeTitleBottomPadding 4; SubtitleBottomPadding 8
//   TitleWidthFraction 0.9
// Scroll:
//   largeTitleAlpha = 1 - (collapsedFraction * 3).coerceIn(0, 1)
//   smallTitleVisible = collapsedFraction * 3 >= 1
// Small title enter: folmeSpring(damping=1.0, response=0.3), alpha 1, y 0.
// Small title exit:  folmeSpring(damping=1.0, response=0.15), alpha 0, y 20.
// Title colours animate with tween(50ms).

import { animate, motionValue } from 'motion-v'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { folmeSpringByResponse } from '../../anim'
import { MiuixText } from '../text'
import type { MiuixTopAppBarScrollBehavior } from './useTopAppBarScrollBehavior'

defineOptions({ name: 'MiuixTopAppBar' })

interface Props {
  title?: string
  largeTitle?: string
  subtitle?: string
  color?: string
  titleColor?: string
  largeTitleColor?: string
  subtitleColor?: string
  scrollBehavior?: MiuixTopAppBarScrollBehavior | null
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  subtitle: '',
  color: 'var(--m-color-surface)',
  titleColor: 'var(--m-color-on-surface)',
  largeTitleColor: 'var(--m-color-on-surface)',
  subtitleColor: 'var(--m-color-on-surface-variant-summary)',
  scrollBehavior: null,
})

const rootRef = ref<HTMLElement | null>(null)
const navRef = ref<HTMLElement | null>(null)
const actionsRef = ref<HTMLElement | null>(null)
const smallTitleRef = ref<HTMLElement | null>(null)
const smallSubtitleRef = ref<HTMLElement | null>(null)
const largeColumnRef = ref<HTMLElement | null>(null)
const bottomRef = ref<HTMLElement | null>(null)

const rootWidth = ref(0)
const navWidth = ref(0)
const actionsWidth = ref(0)
const smallTitleHeight = ref(0)
const smallSubtitleHeight = ref(0)
const largeColumnHeight = ref(0)
const bottomHeight = ref(0)

const fallbackOffset = ref(0)
const heightOffset = computed(
  () => props.scrollBehavior?.state.heightOffset ?? fallbackOffset.value,
)
const collapsedFraction = computed(() => props.scrollBehavior?.collapsedFraction.value ?? 0)
const largeTitleAlpha = computed(() => 1 - Math.min(1, Math.max(0, collapsedFraction.value * 3)))
const smallTitleVisible = computed(() => collapsedFraction.value * 3 >= 1)

const titleMaxWidth = computed(() => {
  const available = Math.max(0, rootWidth.value - navWidth.value - actionsWidth.value)
  return available * 0.9
})

const expandedBottomPadding = computed(() => (props.subtitle ? 8 : 4))
const barHeight = computed(() => 52 + largeColumnHeight.value + heightOffset.value)
const smallSubtitleBottom = computed(
  () => 26 + smallTitleHeight.value / 2 + smallSubtitleHeight.value,
)
const contentTop = computed(
  () => Math.max(barHeight.value, smallSubtitleBottom.value) + expandedBottomPadding.value,
)
const layoutHeight = computed(() => contentTop.value + bottomHeight.value)
const layoutHeightPx = computed(() => `${layoutHeight.value}px`)

const smallAlphaMv = motionValue(smallTitleVisible.value ? 1 : 0)
const smallYMv = motionValue(smallTitleVisible.value ? 0 : 20)
const smallAlpha = ref(smallTitleVisible.value ? 1 : 0)
const smallY = ref(smallTitleVisible.value ? 0 : 20)
smallAlphaMv.on('change', (v: number) => (smallAlpha.value = v))
smallYMv.on('change', (v: number) => (smallY.value = v))

let alphaAnim: { stop: () => void } | null = null
let yAnim: { stop: () => void } | null = null

watch(smallTitleVisible, (visible) => {
  alphaAnim?.stop()
  yAnim?.stop()
  const transition = visible ? folmeSpringByResponse(1.0, 0.3) : folmeSpringByResponse(1.0, 0.15)
  alphaAnim = animate(smallAlphaMv, visible ? 1 : 0, transition)
  yAnim = animate(smallYMv, visible ? 0 : 20, transition)
})

const smallTitleStyle = computed(() => ({
  maxWidth: `${titleMaxWidth.value}px`,
  opacity: smallAlpha.value,
  transform: `translate(-50%, calc(-50% + ${smallY.value}px))`,
}))

const largeTitleStyle = computed(() => ({
  opacity: largeTitleAlpha.value,
  transform: `translateY(${heightOffset.value}px)`,
}))

function measure(): void {
  rootWidth.value = rootRef.value?.clientWidth ?? 0
  navWidth.value = navRef.value?.offsetWidth ?? 0
  actionsWidth.value = actionsRef.value?.offsetWidth ?? 0
  smallTitleHeight.value = smallTitleRef.value?.offsetHeight ?? 0
  smallSubtitleHeight.value = smallSubtitleRef.value?.offsetHeight ?? 0
  largeColumnHeight.value = largeColumnRef.value?.offsetHeight ?? 0
  bottomHeight.value = bottomRef.value?.offsetHeight ?? 0
  props.scrollBehavior?.setHeightOffsetLimit(largeColumnHeight.value)
}

let ro: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(measure)
    ;[
      rootRef,
      navRef,
      actionsRef,
      smallTitleRef,
      smallSubtitleRef,
      largeColumnRef,
      bottomRef,
    ].forEach((item) => {
      if (item.value) ro?.observe(item.value)
    })
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
  alphaAnim?.stop()
  yAnim?.stop()
})
</script>

<template>
  <div
    ref="rootRef"
    class="m-top-app-bar"
    :style="{
      background: props.color,
      height: layoutHeightPx,
      minHeight: layoutHeightPx,
      maxHeight: layoutHeightPx,
      flexBasis: layoutHeightPx,
    }"
  >
    <div class="m-top-app-bar__row">
      <div ref="navRef" class="m-top-app-bar__nav">
        <slot name="navigation" />
      </div>
      <div class="m-top-app-bar__title" :style="smallTitleStyle">
        <div ref="smallTitleRef" class="m-top-app-bar__measure">
          <MiuixText
            type="title3"
            weight="medium"
            :color="props.titleColor"
            class="m-top-app-bar__title-text"
          >
            {{ props.title }}
          </MiuixText>
        </div>
        <div v-if="props.subtitle" ref="smallSubtitleRef" class="m-top-app-bar__small-subtitle">
          <MiuixText type="body2" :color="props.subtitleColor">
            {{ props.subtitle }}
          </MiuixText>
        </div>
      </div>
      <div ref="actionsRef" class="m-top-app-bar__actions">
        <slot name="actions" />
      </div>
    </div>

    <div class="m-top-app-bar__large" :style="largeTitleStyle">
      <div ref="largeColumnRef" class="m-top-app-bar__large-column">
        <MiuixText type="title1" :color="props.largeTitleColor" class="m-top-app-bar__large-title">
          {{ props.largeTitle ?? props.title }}
        </MiuixText>
        <MiuixText v-if="props.subtitle" type="body2" :color="props.subtitleColor">
          {{ props.subtitle }}
        </MiuixText>
      </div>
    </div>

    <div ref="bottomRef" class="m-top-app-bar__bottom" :style="{ top: `${contentTop}px` }">
      <slot name="bottom" />
    </div>
  </div>
</template>

<style lang="scss">
.m-top-app-bar {
  position: relative;
  width: 100%;
  overflow: hidden;
  box-sizing: border-box;

  .m-text {
    transition: color 50ms linear;
  }

  &__row {
    position: absolute;
    inset: 0 0 auto;
    height: 52px;
    z-index: 1;
  }

  &__nav,
  &__actions {
    position: absolute;
    top: 0;
    height: 52px;
    display: flex;
    align-items: center;
  }

  &__nav {
    left: 0;
    padding-left: 16px;
    min-width: 0;
  }

  &__actions {
    right: 0;
    gap: 0;
    padding-right: 16px;
  }

  &__title {
    position: absolute;
    left: 50%;
    top: 26px;
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    text-align: center;
    pointer-events: none;
    will-change: opacity, transform;
  }

  &__measure,
  &__small-subtitle,
  &__title-text {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__small-subtitle {
    position: absolute;
    top: 100%;
  }

  &__large {
    position: absolute;
    left: 26px;
    right: 26px;
    top: 52px;
    will-change: opacity, transform;
  }

  &__large-column {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: flex-start;
  }

  &__large-title {
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  &__bottom {
    position: absolute;
    left: 0;
    right: 0;
    width: 100%;
  }
}
</style>
