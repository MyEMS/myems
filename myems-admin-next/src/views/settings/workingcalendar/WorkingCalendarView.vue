<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li
              v-for="tab in tabs"
              :key="tab.key"
              :class="{ active: activeTab === tab.key }"
            >
              <a
                href="#"
                @click.prevent="activate(tab.key)"
              >{{ t(tab.labelKey) }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div
              v-if="visited.calendar"
              v-show="activeTab === 'calendar'"
              class="tab-pane"
              :class="{ active: activeTab === 'calendar' }"
            >
              <WorkingCalendarTab @changed="onCalendarChanged" />
            </div>
            <div
              v-if="visited.nonworkingday"
              v-show="activeTab === 'nonworkingday'"
              class="tab-pane"
              :class="{ active: activeTab === 'nonworkingday' }"
            >
              <NonWorkingDayTab :version="calendarVersion" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import WorkingCalendarTab from './tabs/WorkingCalendarTab.vue';
import NonWorkingDayTab from './tabs/NonWorkingDayTab.vue';

// "Working Calendar" page (menu item /settings/workingcalendar), a port of
// views/settings/workingcalendar/workingcalendar.html +
// WorkingCalendarMasterController. Two tabs: working calendar list and non
// working day. The master controller only relayed one broadcast
// (handleEmitWorkingCalendarChanged -> handleBroadcastWorkingCalendarChanged),
// so the non working day tab reloads its calendar select whenever the calendar
// tab changes: a single version counter drives that here.

const { t } = useI18n();

const tabs = [
  { key: 'calendar', labelKey: 'COMMON.WORKING_CALENDAR' },
  { key: 'nonworkingday', labelKey: 'SETTING.NON_WORKING_DAY' }
];

const activeTab = ref('calendar');
const visited = reactive({
  calendar: true,
  nonworkingday: false
});
const calendarVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onCalendarChanged() {
  calendarVersion.value += 1;
}
</script>
