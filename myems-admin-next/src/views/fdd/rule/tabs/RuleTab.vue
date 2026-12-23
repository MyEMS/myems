<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addRule"
    >
      <i class="fa fa-plus-circle" />
      {{ t('FDD.ADD_RULE') }}
    </a>
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      style="margin-left: 4px"
      @click.prevent="openImport"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.IMPORT') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="rules"
    >
      <template #cell-is_enabled="{ row }">
        {{ row.is_enabled ? t('SETTING.ON') : t('SETTING.OFF') }}
      </template>
      <template #cell-is_run_immediately="{ row }">
        {{ row.is_run_immediately ? t('SETTING.ON') : t('SETTING.OFF') }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editRule(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="exportRule(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneRule(row)"
        >{{ t('SETTING.CLONE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="runRule(row)"
        >{{ t('FDD.IS_RUN_IMMEDIATELY') }}</a>
      </template>
    </DataTable>

    <RuleModal
      v-if="modal"
      :operation="modal.operation"
      :rule="modal.rule"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <JsonExportModal
      v-if="exportData !== null"
      :exportdata="exportData"
      @close="exportData = null"
    />

    <JsonImportModal
      v-if="importing"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_RULE_FORMAT_HINT')"
      @submit="onImportSubmit"
      @close="importing = false"
    />

    <AppConfirm
      v-if="deleting"
      :title="t('SWEET.TITLE')"
      :text="t('SWEET.TEXT')"
      :confirm-text="t('SWEET.CONFIRM_BUTTON_TEXT')"
      :cancel-text="t('SWEET.CANCEL_BUTTON_TEXT')"
      @confirm="onDeleteConfirmed"
      @cancel="deleting = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import RuleModal from '@/components/modals/RuleModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listRules,
  createRule,
  updateRule,
  runRule as runRuleApi,
  deleteRule as deleteRuleApi,
  exportRule as exportRuleApi,
  importRule,
  cloneRule as cloneRuleApi
} from '@/api/rule';

// FDD rule list tab, a port of views/fdd/rule.html (the single uib-tab) +
// RuleController: an 11-column table with add / import on top (no search box)
// and edit / delete / export / clone / run per row. The is_enabled /
// is_run_immediately cells render SETTING.ON / SETTING.OFF like the legacy
// ternaries. All toast templates use FDD.RULE (rule.controller.js).

const { t } = useI18n();
const toaster = useToaster();

const rules = ref([]);
const modal = ref(null); // { operation, rule }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importRule in the controller), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Rule Name',
    category: 'METER',
    fdd_code: 'METER01',
    priority: 'HIGH',
    channel: 'WEB',
    expression: '{"condition":"value > 0"}',
    message_template: 'Rule message',
    is_enabled: true,
    is_run_immediately: true
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'category', label: t('FDD.CATEGORY') },
  { key: 'fdd_code', label: t('FDD.FDD_CODE') },
  { key: 'priority', label: t('FDD.PRIORITY') },
  { key: 'channel', label: t('FDD.CHANNEL') },
  { key: 'is_enabled', label: t('FDD.IS_ENABLED') },
  { key: 'last_run_datetime', label: t('FDD.LAST_RUN_DATETIME') },
  { key: 'next_run_datetime', label: t('FDD.NEXT_RUN_DATETIME') },
  { key: 'is_run_immediately', label: t('FDD.IS_RUN_IMMEDIATELY') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadRules() {
  listRules()
    .then((response) => {
      rules.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addRule() {
  modal.value = { operation: 'add', rule: null };
}

function editRule(row) {
  modal.value = { operation: 'edit', rule: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// whole object goes into the {"data": ...} envelope unchanged.
function onModalSave(rule) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('FDD.RULE');
  const request = isEdit ? updateRule(rule) : createRule(rule);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadRules();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t(isEdit ? 'TOASTER.ERROR_UPDATE_BODY' : 'TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

// Legacy runRule: PUT /{id}/run with the row; the error toast uses the server
// title / description directly instead of the CRUD templates.
function runRule(row) {
  runRuleApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('FDD.RUN_SUBMITTED'),
        showCloseButton: true
      });
      loadRules();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'TOASTER.SUCCESS_TITLE'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('FDD.RULE');
  deleteRuleApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadRules();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_DELETE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function exportRule(row) {
  exportRuleApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneRule(row) {
  const template = t('FDD.RULE');
  cloneRuleApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadRules();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function openImport() {
  importing.value = true;
}

function onImportSubmit(importdata) {
  importing.value = false;
  const template = t('FDD.RULE');
  importRule(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadRules();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

onMounted(() => {
  loadRules();
});
</script>
