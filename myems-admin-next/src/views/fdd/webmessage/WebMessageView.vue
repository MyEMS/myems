<template>
  <div>
    <!-- Master controller part (legacy WebMessageMasterController only relayed
         $emit/$broadcast events between the option panel and the tab, which
         becomes plain props / events here). -->
    <div class="sidebard-panel">
      <div>
        <div class="form-group no-margin">
          <label>{{ t('FDD.PRIORITY') }}</label>
          <!-- Legacy ui-select (allow-clear=false) becomes a plain select
               bound to the option value; label shows the translated key. -->
          <select
            v-model="priority"
            class="form-control m-b"
          >
            <option
              v-for="option in priorityOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.key }}
            </option>
          </select>
        </div>
        <div class="form-group no-margin">
          <label>{{ t('SETTING.STATUS') }}</label>
          <select
            v-model="status"
            class="form-control m-b"
          >
            <option
              v-for="option in statusOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.key }}
            </option>
          </select>
        </div>
        <div class="form-group no-margin">
          <label>{{ t('COMMON.DATE') }}</label>
          <!-- Legacy daterangepicker (YYYY-MM-DDTHH:mm:ss, timePickerSeconds)
               is replaced by two native datetime-local inputs, no new npm
               dependency. -->
          <input
            v-model="daterange.startDate"
            type="datetime-local"
            class="form-control date-picker m-t-xs"
            step="1"
            :placeholder="t('SETTING.SELECT_DATE')"
          >
          <input
            v-model="daterange.endDate"
            type="datetime-local"
            class="form-control date-picker m-t-xs"
            step="1"
            :placeholder="t('SETTING.SELECT_DATE')"
          >
        </div>
      </div>
      <div class="m-t-md">
        <div class="row">
          <div class="col-sm-12">
            <button
              class="btn btn-primary btn-rounded btn-block btn-outline"
              @click="execute"
            >
              <i class="fa fa-send" />
              <strong>{{ t('COMMON.EXECUTE') }}</strong>
            </button>
          </div>
        </div>
      </div>
      <div class="m-t-md">
        <div class="row">
          <div class="col-sm-12">
            <button
              class="btn btn-default btn-rounded btn-block btn-outline"
              @click="markAllAsRead"
            >
              <i class="fa fa-send" />
              <strong>{{ t('FDD.MARK_ALL_AS_READ') }}</strong>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="wrapper sidebar-content wrapper-content">
      <div class="row">
        <div class="col-lg-12">
          <div class="tabs-container">
            <ul class="nav nav-tabs">
              <li class="active">
                <a
                  href="#"
                  @click.prevent
                >{{ t('FDD.WEB_ALARM_LIST') }}</a>
              </li>
            </ul>
            <div class="tab-content">
              <div class="tab-pane active">
                <WebMessageTab
                  :rows="rows"
                  @changed="execute"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import WebMessageTab from './tabs/WebMessageTab.vue';
import { listWebMessages, markAllWebMessageAsRead } from '@/api/webmessage';

// "Web Alarms" page (menu item /fdd/webmessage), a port of
// views/fdd/webmessage.html + WebMessageMaster/Option/Message controllers: a
// left option panel (priority + status + date range + execute + mark all as
// read) feeding a single tab (heading FDD.WEB_ALARM_LIST). Like the text /
// email message pages the query runs once on page load with the last seven
// days, only 200 responses replace the rows and the daterangepicker apply
// handler was commented out, so only the Execute button triggers a query.
// Legacy variable name typo "prorities" is internal only and not ported.

const { t } = useI18n();

const rows = ref([]);

// Legacy option lists (value sent to the API, key shown in the dropdown);
// untranslated $translate.instant fallbacks are not a case here since all
// FDD.* keys exist in every locale.
const priorityOptions = [
  { key: t('FDD.ALL'), value: 'all' },
  { key: t('FDD.LOW'), value: 'low' },
  { key: t('FDD.MEDIUM'), value: 'medium' },
  { key: t('FDD.HIGH'), value: 'high' },
  { key: t('FDD.CRITICAL'), value: 'critical' }
];
const statusOptions = [
  { key: t('FDD.ALL'), value: 'all' },
  { key: t('FDD.READ'), value: 'read' },
  { key: t('FDD.UNREAD'), value: 'new' },
  { key: t('FDD.ACKNOWLEDGED'), value: 'acknowledged' }
];

// format a Date as a datetime-local value with seconds (YYYY-MM-DDTHH:mm:ss)
function formatLocal(date) {
  const p = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) +
    'T' + p(date.getHours()) + ':' + p(date.getMinutes()) + ':' + p(date.getSeconds());
}

// legacy moment().format().slice(0, 19): restore seconds when the native
// input only carries minutes so the API's "%Y-%m-%dT%H:%M:%S" parse succeeds
function toApiValue(value) {
  if (!value) return value;
  if (value.length >= 19) return value.substring(0, 19);
  if (value.length === 16) return value + ':00';
  return value;
}

// Legacy defaults: priority/status = {key: FDD.ALL, value: 'all'},
// startDate = moment().subtract(7, 'days'), endDate = moment().
const now = new Date();
const minusSeven = new Date();
minusSeven.setDate(minusSeven.getDate() - 7);
const daterange = reactive({
  startDate: formatLocal(minusSeven),
  endDate: formatLocal(now)
});
const priority = ref('all');
const status = ref('all');

function execute() {
  // legacy emits { load: true } first, which clears the table
  rows.value = [];
  listWebMessages({
    status: status.value,
    priority: priority.value,
    startdatetime: toApiValue(daterange.startDate),
    enddatetime: toApiValue(daterange.endDate)
  })
    .then((response) => {
      rows.value = response.status === 200 ? response.data : [];
    })
    .catch(() => {
      // legacy only broadcasts data on HTTP 200; failures leave it empty
      rows.value = [];
    });
}

function markAllAsRead() {
  // legacy sends {"status": "read"} to /webmessagesnew and only re-runs the
  // table query on HTTP 200, without any toaster message
  markAllWebMessageAsRead()
    .then((response) => {
      if (response.status === 200) {
        execute();
      }
    })
    .catch(() => {
      // legacy ignores failures silently
    });
}

onMounted(() => {
  // legacy option controller runs $timeout(execute, 0) on load
  execute();
});
</script>
