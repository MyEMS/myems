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
              >{{ t('SETTING.ENERGY_PLAN_FILE') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <EnergyPlanFileTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import EnergyPlanFileTab from './tabs/EnergyPlanFileTab.vue';

// "Energy Plan File" page (menu item /settings/energyplanfile), a port of
// views/settings/energyplanfile/energyplanfile.html +
// EnergyPlanFileController. The legacy page is a single uib-tab (heading
// SETTING.ENERGY_PLAN_FILE) with no master controller or dialog, so all
// logic lives in the tab.

const { t } = useI18n();
</script>
