<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('TENANT.BIND_WORKING_CALENDAR_DESCRIPTION')"
      :more-text="t('TENANT.BIND_WORKING_CALENDAR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="tenants"
      :selected-meter="currentTenant"
      :enabled="!!currentTenant"
      :entity-title="t('COMMON.TENANT')"
      :select-label="t('SETTING.SELECT_TENANT')"
      :bound-title="t('WORKING_CALENDAR.N_S_WORKING_CALENDAR')"
      :source-title="t('SETTING.WORKING_CALENDAR')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onTenantChange"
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
import { listTenants, listTenantWorkingCalendars, bindTenantWorkingCalendar, unbindTenantWorkingCalendar } from '@/api/tenant';

// Bind Working Calendar tab for tenant, a port of TenantWorkingCalendarController.
// All working calendars listed; bound ones excluded from source.
// Unlike sensor/point tabs, the bound heading has no tenant-name prefix (legacy).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const tenants = ref([]);
const currentTenant = ref(null);
const workingCalendars = ref([]);
const tenantwcs = ref([]);

const bound = computed(() =>
  tenantwcs.value.map((wc) => ({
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

function loadTenants() {
  listTenants()
    .then((r) => { tenants.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadWorkingCalendars() {
  listAllWorkingCalendars()
    .then((r) => { workingCalendars.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadTenantWC(tid) {
  listTenantWorkingCalendars(tid)
    .then((r) => { tenantwcs.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onTenantChange(tenant) {
  currentTenant.value = tenant;
  if (tenant && tenant.id) {
    loadTenantWC(tenant.id);
  } else {
    tenantwcs.value = [];
  }
}

function onPair(wcId) {
  if (!currentTenant.value) { onBlocked(); return; }
  bindTenantWorkingCalendar(currentTenant.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadTenantWC(currentTenant.value.id);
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
  if (!currentTenant.value) { onBlocked(); return; }
  unbindTenantWorkingCalendar(currentTenant.value.id, wcId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_WORKING_CALENDAR_SUCCESS'),
        showCloseButton: true
      });
      loadTenantWC(currentTenant.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_TENANT_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentTenant.value) loadTenantWC(currentTenant.value.id);
});

watch(() => props.version, () => { loadTenants(); });

onMounted(() => {
  loadTenants();
  loadWorkingCalendars();
});
</script>
