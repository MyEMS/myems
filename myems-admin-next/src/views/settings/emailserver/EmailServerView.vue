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
              >{{ t('SETTING.EMAIL_SERVER') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <EmailServerTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import EmailServerTab from './tabs/EmailServerTab.vue';

// "Email Server" page (menu item /settings/emailserver), a port of
// views/settings/emailserver/emailserver.html + EmailServerController. The
// legacy page is a single uib-tab (heading SETTING.EMAIL_SERVER) with no
// master controller, so all logic lives in the tab.

const { t } = useI18n();
</script>
