<template>
  <div class="alert alert-info">
    <p>
      {{ text }}
      <a
        v-if="moreText"
        class="pull-right"
        href="#"
        @click.prevent="expanded = !expanded"
      >{{ expanded ? t('COMMON.COLLAPSE') : t('COMMON.CLICK_TO_EXPAND_FOR_MORE_DESCRIPTION') }}</a>
    </p>
    <div v-if="moreText && expanded">
      <hr>
      <p>{{ moreText }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Collapsible description banner shared by the legacy CRUD pages
// (alert alert-info + uib-collapse panel in category.html and friends).
// Legacy quirk kept: the toggle link shows COMMON.COLLAPSE while expanded
// and COMMON.CLICK_TO_EXPAND_FOR_MORE_DESCRIPTION while collapsed; the
// detail panel starts collapsed. Callers pass already-translated strings.

const { t } = useI18n();

defineProps({
  text: { type: String, required: true },
  moreText: { type: String, default: '' }
});

const expanded = ref(false);
</script>
