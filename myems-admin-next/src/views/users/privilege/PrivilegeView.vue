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
              >{{ t('USER.PRIVILEGE_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <PrivilegeTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import PrivilegeTab from './tabs/PrivilegeTab.vue';

// "Privilege" page (menu item /users/privilege), a port of
// views/users/privilege/privilege.html. The legacy page is a single uib-tab
// with no master controller and no broadcasts, so all logic lives in the tab.

const { t } = useI18n();
</script>
