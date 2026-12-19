<template>
  <select
    class="form-control"
    :value="appStore.language"
    @change="onChange"
  >
    <option
      v-for="option in LANGUAGE_OPTIONS"
      :key="option.value"
      :value="option.value"
    >
      {{ option.name }}
    </option>
  </select>
</template>

<script setup>
import { useAppStore } from '@/stores/app';
import { setLocale } from '@/locales';
import { LANGUAGE_OPTIONS } from '@/locales/languages';

// Language selector, replicates the login page dropdown of the legacy admin.
// Switching persists to localStorage.myems_admin_ui_language (legacy key).

const appStore = useAppStore();

async function onChange(event) {
  const lang = event.target.value;
  const applied = await setLocale(lang);
  if (applied) {
    appStore.setLanguage(lang);
  }
}
</script>
