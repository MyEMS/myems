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
              >{{ t('IOTSIMCARD.IOTSIMCARD') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <IoTSIMCardTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import IoTSIMCardTab from './tabs/IoTSIMCardTab.vue';

// "IoT SIM Card" page (menu item /settings/iotsimcard), a port of
// views/settings/iotsimcard/iotsimcard.html. The legacy page is a single
// uib-tab (heading IOTSIMCARD.IOTSIMCARD); the master controller only relays
// a changed broadcast with no listeners, so all logic lives in the tab.

const { t } = useI18n();
</script>
