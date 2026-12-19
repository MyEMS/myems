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
              >{{ t('USER.API_KEY_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <ApiKeyTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import ApiKeyTab from './tabs/ApiKeyTab.vue';

// "API Key" page (menu item /users/apikey), a port of
// views/users/apikey/apikey.html. The legacy page is a single uib-tab with no
// master controller and no broadcasts, so all logic lives in the tab.

const { t } = useI18n();
</script>
