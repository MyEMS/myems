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
              >{{ t('SETTING.COMMAND') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <CommandTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import CommandTab from './tabs/CommandTab.vue';

// "Command" page (menu item /settings/command), a port of
// views/settings/command/command.html. The legacy page is a single uib-tab;
// its master controller only relays a command-changed broadcast that has no
// listeners on this page, so all logic lives in the tab.

const { t } = useI18n();
</script>
