<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('STORE.BIND_WORKING_CALENDAR_DESCRIPTION')"
      :more-text="t('STORE.BIND_WORKING_CALENDAR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="stores"
      :selected-meter="currentStore"
      :enabled="!!currentStore"
      :entity-title="t('COMMON.STORE')"
      :select-label="t('SETTING.SELECT_STORE')"
      :bound-title="t('WORKING_CALENDAR.N_S_WORKING_CALENDAR')"
      :source-title="t('SETTING.WORKING_CALENDAR')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onStoreChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listAllWorkingCalendars } from '@/api/space';
import { listStores, listStoreWorkingCalendars, bindStoreWorkingCalendar, unbindStoreWorkingCalendar } from '@/api/store';

// Bind Working Calendar tab for store, a port of StoreWorkingCalendarController.
// All working calendars listed; bound ones excluded from source.
// Unlike sensor/point tabs, the bound heading has no store-name prefix (legacy).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stores = ref([]);
const currentStore = ref(null);
const workingCalendars = ref([]);
const storewcs = ref([]);

const bound = computed(() =>
  storewcs.value.map((wc) => ({
    id: wc.id,
    name: wc.name,
    title: wc.name
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  workingCalendars.value
    .filter((wc) => !boundIds.value.has(wc.id))
    .map((wc) => ({ id: wc.id, name: wc.name }))
);

function loadStores() {
  listStores()
    .then((r) => { stores.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadWorkingCalendars() {
  listAllWorkingCalendars()
    .then((r) => { workingCalendars.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadStoreWC(sid) {
  listStoreWorkingCalendars(sid)
    .then((r) => { storewcs.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onStoreChange(store) {
  currentStore.value = store;
  if (store && store.id) {
    loadStoreWC(store.id);
  } else {
    storewcs.value = [];
  }
}

function onPair(wcId) {
  if (!currentStore.value) { onBlocked(); return; }
  bindStoreWorkingCalendar(currentStore.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadStoreWC(currentStore.value.id);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function onUnbind(wcId) {
  if (!currentStore.value) { onBlocked(); return; }
  unbindStoreWorkingCalendar(currentStore.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadStoreWC(currentStore.value.id);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function onBlocked() {
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_STORE_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentStore.value) loadStoreWC(currentStore.value.id);
});

watch(() => props.version, () => { loadStores(); });

onMounted(() => {
  loadStores();
  loadWorkingCalendars();
});
</script>
