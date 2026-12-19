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
              >{{ t('FDD.RULE_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <RuleTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import RuleTab from './tabs/RuleTab.vue';

// "Rules" page (menu item /fdd/rule, FDD group), a port of views/fdd/rule.html
// + RuleController. The legacy page is a single uib-tab (heading
// FDD.RULE_LIST) with no master controller, so all logic lives in the tab.

const { t } = useI18n();
</script>
