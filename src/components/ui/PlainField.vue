<template>
  <div class="space-y-1.5">
    <label :for="id" class="block text-sm font-medium text-heading">{{ label }}</label>
    <input
      :id="id"
      :type="type"
      :value="modelValue"
      class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <p v-if="hint" class="text-xs text-muted">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
/**
 * Campo simples de configurações — sem validação, ao contrário do `FormField`,
 * que vive dentro de um formulário do vee-validate.
 */
withDefaults(
  defineProps<{
    id?: string
    label: string
    modelValue: string | number
    type?: string
    hint?: string
  }>(),
  { type: 'text' }
)

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()
</script>
