<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('KNOWLEDGEFILE.KNOWLEDGE_FILE_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <KnowledgeFileTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import KnowledgeFileTab from './tabs/KnowledgeFileTab.vue';

// "Knowledge File" settings page (menu item /settings/knowledgefile), a port of
// views/settings/knowledgefile/knowledgefile.html. The legacy page is a single
// uib-tab labelled KNOWLEDGEFILE.KNOWLEDGE_FILE_LIST holding a dropzone plus the
// file table, with no master controller / broadcasts, so the tab structure is
// kept 1:1 and all logic lives in KnowledgeFileTab.
const { t } = useI18n();
</script>
