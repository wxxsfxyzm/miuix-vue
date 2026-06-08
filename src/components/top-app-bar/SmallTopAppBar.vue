<script setup lang="ts">
// Copyright 2026, miuix-vue contributors
// SPDX-License-Identifier: Apache-2.0
//
// Ported from miuix-ui/.../basic/TopAppBar.kt SmallTopAppBarLayout.
//
// Constants:
//   TitlePadding 26; NavigationIconPadding 16; ActionIconPadding 16
//   CollapsedHeight 52; SmallTopAppBarCenterHeight 50
//   SubtitleBottomPadding 8; TitleWidthFraction 0.9
// Title colours animate with tween(50ms). The optional scrollBehavior is pinned
// by setting heightOffsetLimit to 0, matching SmallTopAppBar's SideEffect.

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { MiuixText } from '../text'
import type { MiuixTopAppBarScrollBehavior } from './useTopAppBarScrollBehavior'

defineOptions({ name: 'MiuixSmallTopAppBar' })

interface Props {
  title?: string
  subtitle?: string
  color?: string
  titleColor?: string
  subtitleColor?: string
  scrollBehavior?: MiuixTopAppBarScrollBehavior | null
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  subtitle: '',
  color: 'var(--m-color-surface)',
  titleColor: 'var(--m-color-on-surface)',
  subtitleColor: 'var(--m-color-on-surface-variant-summary)',
  scrollBehavior: null,
})

const rootRef = ref<HTMLElement | null>(null)
const navRef = ref<HTMLElement | null>(null)
const actionsRef = ref<HTMLElement | null>(null)
const titleRef = ref<HTMLElement | null>(null)
const subtitleRef = ref<HTMLElement | null>(null)
const bottomRef = ref<HTMLElement | null>(null)

const rootWidth = ref(0)
const navWidth = ref(0)
const actionsWidth = ref(0)
const titleHeight = ref(0)
const subtitleHeight = ref(0)
const bottomHeight = ref(0)

const titleMaxWidth = computed(() => {
  const available = Math.max(0, rootWidth.value - navWidth.value - actionsWidth.value)
  return available * 0.9
})

const subtitleBottomPadding = computed(() => (props.subtitle ? 8 : 0))
const contentTop = computed(() => {
  const subtitleY = 25 + titleHeight.value / 2
  return Math.max(52, subtitleY + subtitleHeight.value + subtitleBottomPadding.value)
})
const layoutHeight = computed(() => contentTop.value + bottomHeight.value)

function measure(): void {
  rootWidth.value = rootRef.value?.clientWidth ?? 0
  navWidth.value = navRef.value?.offsetWidth ?? 0
  actionsWidth.value = actionsRef.value?.offsetWidth ?? 0
  titleHeight.value = titleRef.value?.offsetHeight ?? 0
  subtitleHeight.value = subtitleRef.value?.offsetHeight ?? 0
  bottomHeight.value = bottomRef.value?.offsetHeight ?? 0
  props.scrollBehavior?.setHeightOffsetLimit(0)
}

let ro: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(measure)
    ;[rootRef, navRef, actionsRef, titleRef, subtitleRef, bottomRef].forEach((item) => {
      if (item.value) ro?.observe(item.value)
    })
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})
</script>

<template>
  <div
    ref="rootRef"
    class="m-small-top-app-bar"
    :style="{ background: props.color, height: `${layoutHeight}px` }"
  >
    <div class="m-small-top-app-bar__row">
      <div ref="navRef" class="m-small-top-app-bar__nav">
        <slot name="navigation" />
      </div>
      <div class="m-small-top-app-bar__title" :style="{ maxWidth: `${titleMaxWidth}px` }">
        <div ref="titleRef" class="m-small-top-app-bar__measure">
          <MiuixText
            type="title3"
            weight="medium"
            :color="props.titleColor"
            class="m-small-top-app-bar__title-text"
          >
            {{ props.title }}
          </MiuixText>
        </div>
        <div v-if="props.subtitle" ref="subtitleRef" class="m-small-top-app-bar__subtitle">
          <MiuixText type="body2" :color="props.subtitleColor">
            {{ props.subtitle }}
          </MiuixText>
        </div>
      </div>
      <div ref="actionsRef" class="m-small-top-app-bar__actions">
        <slot name="actions" />
      </div>
    </div>
    <div ref="bottomRef" class="m-small-top-app-bar__bottom" :style="{ top: `${contentTop}px` }">
      <slot name="bottom" />
    </div>
  </div>
</template>

<style lang="scss">
.m-small-top-app-bar {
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
    top: 25px;
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    text-align: center;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  &__measure,
  &__title-text,
  &__subtitle {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__subtitle {
    position: absolute;
    top: 100%;
  }

  &__bottom {
    position: absolute;
    left: 0;
    right: 0;
    width: 100%;
  }
}
</style>
