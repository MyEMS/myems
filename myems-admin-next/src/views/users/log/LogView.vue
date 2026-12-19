<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="nav-item">
              <a
                class="nav-link active"
                href="javascript:void(0)"
              >{{ t('MENU.USERSETTING.LOG_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <LogTab :tabs="tabs" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import LogTab from './tabs/LogTab.vue';

// Operation logs view container (MENU.USERSETTING.LOG), 1:1 against
// myems-admin views/users/log/log.html: a single tab holding the read-only
// log list (no master controller, no add/edit/delete).
const tabs = { current: 'list' };
const { t } = useI18n();
</script>
