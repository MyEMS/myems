<template>
  <!-- A single hour/min/second dropdown used three times per time cell.
       Replaces the long <select><option> runs in tariff.model.html. -->
  <select
    :value="modelValue"
    style="background-color: #fff; border-radius: 4px; border: 1px solid"
    @change="$emit('update:modelValue', $event.target.value)"
  >
    <option
      v-for="opt in options"
      :key="opt"
      :value="opt"
    >
      {{ opt }}
    </option>
  </select>
</template>

<script setup>
defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, required: true }
});

defineEmits(['update:modelValue']);
</script>
