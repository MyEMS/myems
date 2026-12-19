<template>
  <div>
    <!-- Master controller part (legacy WechatMessageMasterController only
         relayed $emit/$broadcast events between the option panel and the tab,
         which becomes plain props / events here). -->
    <div class="sidebard-panel">
      <div>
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
                >{{ t('FDD.WECHAT_ALARM_LIST') }}</a>
              </li>
            </ul>
            <div class="tab-content">
              <div class="tab-pane active">
                <WechatMessageTab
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
import WechatMessageTab from './tabs/WechatMessageTab.vue';
import { listWechatMessages } from '@/api/wechatmessage';

// "WeChat Alarms" page (menu item /fdd/wechatmessage), a port of
// views/fdd/wechatmessage.html + WechatMessageMaster/Option/Message
// controllers: a left option panel (date range + execute) feeding a single
// tab (heading FDD.WECHAT_ALARM_LIST). Same shape as the text / email message
// pages: the query runs once on page load with the last seven days, a failed
// query just leaves the table empty (only 200 responses are broadcast) and
// the daterangepicker apply handler was commented out, so only the Execute
// button triggers a query.

const { t } = useI18n();

const rows = ref([]);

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

// Legacy $scope.daterange defaults: startDate = moment().subtract(7, 'days'),
// endDate = moment().
const now = new Date();
const minusSeven = new Date();
minusSeven.setDate(minusSeven.getDate() - 7);
const daterange = reactive({
  startDate: formatLocal(minusSeven),
  endDate: formatLocal(now)
});

function execute() {
  // legacy emits { load: true } first, which clears the table
  rows.value = [];
  listWechatMessages(toApiValue(daterange.startDate), toApiValue(daterange.endDate))
    .then((response) => {
      rows.value = response.status === 200 ? response.data : [];
    })
    .catch(() => {
      // legacy only broadcasts data on HTTP 200; failures leave it empty
      rows.value = [];
    });
}

onMounted(() => {
  // legacy option controller runs $timeout(execute, 0) on load
  execute();
});
</script>
