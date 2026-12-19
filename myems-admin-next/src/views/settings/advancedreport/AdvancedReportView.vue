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
              >{{ t('MENU.SETTINGS.ADVANCED_REPORT') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <AdvancedReportTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import AdvancedReportTab from './tabs/AdvancedReportTab.vue';

// "Advanced Report" page (menu item /settings/advancedreport), a port of
// views/settings/advancedreport/advancedreport.html + AdvancedReportController.
// The legacy page is a single uib-tab (heading MENU.SETTINGS.ADVANCED_REPORT)
// with no master controller, so all logic lives in the tab.

const { t } = useI18n();
</script>
