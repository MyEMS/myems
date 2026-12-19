<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('COMMON.MENU') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <MenuTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import MenuTab from './tabs/MenuTab.vue';

// "Menu" settings page (menu item /settings/menu), a port of
// views/settings/menu/menu.html + MenuMasterController.
// The legacy page wraps everything in a single uib-tab labelled COMMON.MENU, so
// the tab structure is kept 1:1; MenuMasterController only relays the
// handleEmitMenuChanged broadcast back to the tree, which the tab now handles
// locally (it owns both the tree and the edit), so no cross-tab wiring is needed.
const { t } = useI18n();
</script>
