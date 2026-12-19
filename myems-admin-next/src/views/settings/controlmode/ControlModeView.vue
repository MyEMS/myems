<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a
                href="#"
                @click.prevent
              >{{ t('SETTING.CONTROL_MODE_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <ControlModeTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import ControlModeTab from './tabs/ControlModeTab.vue';

// "Control Mode" page (menu item /settings/controlmode), a port of
// views/settings/controlmode/controlmode.html. The legacy page is a single
// uib-tab (heading SETTING.CONTROL_MODE_LIST); all logic lives in the tab.

const { t } = useI18n();
</script>
