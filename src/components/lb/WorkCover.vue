<template>
  <img
    :src="lbImage(work.coverSeed, dims.w, dims.h)"
    :alt="work.title"
    loading="lazy"
    :width="dims.w"
    :height="dims.h"
    :class="`aspect-[2/3] w-full rounded-lg object-cover ${className ?? ''}`"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { lbImage } from '@/data/mock'
import type { Work } from '@/data/types'

type Size = 'sm' | 'md' | 'lg'

/**
 * Capa da obra em proporção de livro (2:3).
 *
 * A imagem é determinística pela semente da obra, e a classe `object-cover`
 * ativa o fundo escuro de segurança do `app.css` — se a foto não carregar, o
 * selo de disponibilidade sobreposto continua legível.
 */
const props = withDefaults(
  defineProps<{
    work: Work
    size?: Size
    className?: string
  }>(),
  { size: 'md' }
)

const DIMS: Record<Size, { w: number; h: number }> = {
  sm: { w: 160, h: 230 },
  md: { w: 320, h: 460 },
  lg: { w: 520, h: 740 },
}

const dims = computed(() => DIMS[props.size])
</script>
