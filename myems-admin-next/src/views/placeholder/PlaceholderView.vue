<template>
  <!-- Legacy business views (e.g. views/settings/space/space.html) start
       directly with "wrapper wrapper-content"; the page title lives in the
       topnavbar logo span, there is no breadcrumb row - kept identical here. -->
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="ibox">
          <div class="ibox-title">
            <h5>{{ t(titleKey) }}</h5>
          </div>
          <div class="ibox-content">
            <p>{{ t('COMMON.FEATURE_IN_DEVELOPMENT') }}</p>
            <p class="text-muted">
              Route: {{ route.fullPath }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';

const route = useRoute();
const { t } = useI18n();

// Title comes from the menu-driven route meta (src/menu/config.js, M4)
const titleKey = computed(
  () => (route.meta && route.meta.titleKey) || 'COMMON.FEATURE_IN_DEVELOPMENT'
);
</script>
