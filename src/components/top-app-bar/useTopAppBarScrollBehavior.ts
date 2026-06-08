// Copyright 2026, miuix-vue contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, reactive, type ComputedRef } from 'vue'

export interface MiuixScrollAreaScrollPayload {
  scrollTop: number
  deltaY: number
  clientHeight: number
  scrollHeight: number
}

export interface MiuixTopAppBarState {
  heightOffsetLimit: number
  heightOffset: number
  contentOffset: number
}

export interface MiuixTopAppBarScrollBehavior {
  state: MiuixTopAppBarState
  collapsedFraction: ComputedRef<number>
  setHeightOffsetLimit: (height: number) => void
  onScroll: (payload: MiuixScrollAreaScrollPayload) => void
  collapseBy: (delta: number) => number
  expandBy: (delta: number) => number
  syncWithScrollTop: (scrollTop: number) => void
  reset: () => void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Vue-side equivalent of miuix MiuixScrollBehavior(rememberTopAppBarState()).
 *
 * The web port is driven by the owning scroll container's scrollTop rather than
 * Compose nested-scroll consumption. heightOffsetLimit is written by TopAppBar
 * after measuring the expanded large-title column.
 */
export function useTopAppBarScrollBehavior(): MiuixTopAppBarScrollBehavior {
  const state = reactive<MiuixTopAppBarState>({
    heightOffsetLimit: 0,
    heightOffset: 0,
    contentOffset: 0,
  })

  const collapsedFraction = computed(() =>
    state.heightOffsetLimit !== 0 ? state.heightOffset / state.heightOffsetLimit : 0,
  )

  function coerceHeightOffset(offset: number): number {
    return clamp(offset, state.heightOffsetLimit, 0)
  }

  function setHeightOffsetLimit(height: number): void {
    const limit = -Math.max(0, height)
    if (state.heightOffsetLimit === limit) return
    state.heightOffsetLimit = limit
    state.heightOffset = coerceHeightOffset(state.heightOffset)
  }

  function onScroll(payload: MiuixScrollAreaScrollPayload): void {
    state.contentOffset = -payload.scrollTop
    state.heightOffset = coerceHeightOffset(-payload.scrollTop)
  }

  function collapseBy(delta: number): number {
    const remainingCollapse = -state.heightOffsetLimit + state.heightOffset
    const consumed = Math.min(Math.max(0, delta), Math.max(0, remainingCollapse))
    if (consumed <= 0) return 0
    state.contentOffset -= consumed
    state.heightOffset = coerceHeightOffset(state.heightOffset - consumed)
    return consumed
  }

  function expandBy(delta: number): number {
    const remainingExpand = -state.heightOffset
    const consumed = Math.min(Math.max(0, delta), Math.max(0, remainingExpand))
    if (consumed <= 0) return 0
    state.contentOffset += consumed
    state.heightOffset = coerceHeightOffset(state.heightOffset + consumed)
    return consumed
  }

  function syncWithScrollTop(scrollTop: number): void {
    state.contentOffset = -scrollTop
    state.heightOffset = scrollTop > 0 ? state.heightOffsetLimit : 0
  }

  function reset(): void {
    state.heightOffset = 0
    state.contentOffset = 0
  }

  return {
    state,
    collapsedFraction,
    setHeightOffsetLimit,
    onScroll,
    collapseBy,
    expandBy,
    syncWithScrollTop,
    reset,
  }
}
