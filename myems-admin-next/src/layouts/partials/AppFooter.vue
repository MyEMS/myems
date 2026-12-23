<template>
  <div class="footer">
    <div class="pull-right">
      <strong><a href="https://myems.cn">https://myems.cn</a></strong>
    </div>
    <div>
      <strong>{{ t('MY_EMS_NAME') }} v{{ appVersion }}</strong>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

// Footer ported from myems-admin/views/common/footer.html
// (displays "MY_EMS_NAME v6.12.0", matching package.json).
const { t } = useI18n();
const appVersion = '6.12.0';
</script>
