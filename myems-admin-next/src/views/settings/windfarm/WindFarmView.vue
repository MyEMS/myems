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
              >{{ t('COMMON.WIND_FARM') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <WindFarmTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import WindFarmTab from './tabs/WindFarmTab.vue';

// "Wind Farm" page (menu item /settings/windfarm), a port of
// views/settings/windfarm/windfarm.html + WindFarmMasterController. The legacy
// page is a single uib-tab (heading COMMON.WIND_FARM); the master controller
// only relays a changed broadcast with no external listeners, so all logic
// lives in the tab.

const { t } = useI18n();
</script>
